import { GoogleGenerativeAI } from '@google/generative-ai';
import { generateWithLlama } from '../ai/replicateService';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

interface CVAnalysisResult {
  compatibilityScore: number;
  executiveSummary: string;
  email?: string;
  name?: string;
  phone?: string;
  location?: string;

  // New: Profile Summary
  profileSummary: {
    about: string;
    currentRole: string;
    yearsOfExperience: string;
    careerHighlight: string;
  };

  // New: Education and Qualifications
  education: Array<{
    degree: string;
    institution: string;
    year: string;
    field: string;
  }>;

  certifications: string[];

  // New: Projects
  projects: Array<{
    name: string;
    description: string;
    technologies: string[];
    impact: string;
  }>;

  // New: Work Experience
  workExperience: Array<{
    company: string;
    role: string;
    duration: string;
    highlights: string[];
  }>;

  dimensionScores: {
    technicalFit: { score: number; justification: string };
    experienceQuality: { score: number; justification: string };
    culturalFit: { score: number; justification: string };
  };
  crossFunctionalAnalysis: {
    isPivot: boolean;
    transferableSkills: string[];
    analysis: string;
  };
  structuredAnalysis: {
    experienceRelevance: string;
    technicalSkillsMatch: Array<{ skill: string; proficiency: string }>;
    achievementsAndImpact: string;
    softSkills: string[];
    potentialRedFlags: string[];
  };
  suggestedQuestions: {
    technical: string[];
    behavioral: string[];
    leadership: string[];
    functional: string[];
  };
}

export async function analyzeCV(cvText: string, jobDescription: string): Promise<CVAnalysisResult> {
  const prompt = `You are an expert HR analyst and recruiter. Analyze this CV against the job description and provide a comprehensive, multi-dimensional evaluation.

JOB DESCRIPTION:
${jobDescription}

CANDIDATE CV:
${cvText}

Provide your analysis in the following JSON format (respond with ONLY valid JSON, no markdown):
{
  "name": "Extracted Full Name",
  "email": "Extracted Email Address",
  "phone": "Extracted Phone Number or null",
  "location": "Extracted City/Country or null",
  "compatibilityScore": <number 0-100 based on weighted average>,
  "executiveSummary": "<2-3 sentence executive synthesis of candidate fit>",
  
  "profileSummary": {
    "about": "<2-3 sentence description of who this person is professionally>",
    "currentRole": "<Current or most recent job title>",
    "yearsOfExperience": "<Total years of relevant experience>",
    "careerHighlight": "<Single most impressive career achievement>"
  },

  "education": [
    {
      "degree": "Degree Name (e.g., Bachelor's, Master's)",
      "institution": "University/College Name",
      "year": "Graduation Year",
      "field": "Field of Study"
    }
  ],

  "certifications": ["Certification 1", "Certification 2"],

  "projects": [
    {
      "name": "Project Name",
      "description": "Brief description of what they built/achieved",
      "technologies": ["Tech 1", "Tech 2"],
      "impact": "Business impact or outcome"
    }
  ],

  "workExperience": [
    {
      "company": "Company Name",
      "role": "Job Title",
      "duration": "Duration (e.g., 2020-2023 or 3 years)",
      "highlights": ["Key achievement 1", "Key achievement 2"]
    }
  ],

  "dimensionScores": {
    "technicalFit": { "score": <0-100>, "justification": "<why this score?>" },
    "experienceQuality": { "score": <0-100>, "justification": "<why this score?>" },
    "culturalFit": { "score": <0-100>, "justification": "<why this score?>" }
  },

  "crossFunctionalAnalysis": {
    "isPivot": <boolean: is this candidate changing industries/roles?>,
    "transferableSkills": ["skill 1", "skill 2"],
    "analysis": "<how their past skills apply to this new role>"
  },

  "structuredAnalysis": {
    "experienceRelevance": "<detailed analysis using STAR method logic>",
    "technicalSkillsMatch": [
        { "skill": "React", "proficiency": "Expert" },
        { "skill": "Node.js", "proficiency": "Proficient" }
    ],
    "achievementsAndImpact": "<summary of quantifiable achievements and their business impact>",
    "softSkills": ["Skill 1", "Skill 2"],
    "potentialRedFlags": ["Concern 1", "Concern 2"]
  },

  "suggestedQuestions": {
    "technical": ["question 1", "question 2", "question 3", "question 4"],
    "behavioral": ["question 1", "question 2", "question 3", "question 4"],
    "leadership": ["question 1", "question 2", "question 3"],
    "functional": ["question 1", "question 2", "question 3"]
  }
}

Proficiency Levels for technicalSkillsMatch: [Expert, Proficient, Familiar, Mentioned]

Scoring Guidelines:
- Technical Fit: 40% weight
- Experience Quality: 40% weight
- Cultural/Soft Skills: 20% weight

IMPORTANT: 
- Extract ALL education details from the CV
- Extract ALL projects mentioned (personal, professional, academic)
- Extract recent 3 work experiences with key highlights
- Respond with ONLY the JSON object. Do not include markdown formatting or extra text.`;

  try {
    let responseText: string;

    // Try LongCat first
    if (process.env.LONGCAT_API_KEY) {
      try {
        console.log('🐱 Analyzing CV with LongCat...');
        const { generateWithLongCat } = await import('../ai/longcatService');
        responseText = await generateWithLongCat(prompt, 6000);
      } catch (longcatError: any) {
        console.warn('⚠️ LongCat failed:', longcatError.message);
        // Fall through to Replicate/Gemini
        responseText = await fallbackGeneration(prompt);
      }
    } else {
      responseText = await fallbackGeneration(prompt);
    }

    async function fallbackGeneration(p: string): Promise<string> {
      // Try Replicate (Llama) 
      if (process.env.REPLICATE_API_TOKEN) {
        try {
          console.log('🦙 Analyzing CV with Llama...');
          return await generateWithLlama(p, 5000);
        } catch (llamaError: any) {
          console.warn('⚠️ Replicate failed, trying Gemini:', llamaError.message);
        }
      }
      // Fall through to Gemini
      const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
      const result = await model.generateContent(p);
      return result.response.text();
    }

    // Clean up response - remove markdown code blocks if present
    responseText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

    // Extract JSON if there's other text
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      responseText = jsonMatch[0];
    }

    const analysis: CVAnalysisResult = JSON.parse(responseText);

    // Validate and clamp score
    analysis.compatibilityScore = Math.max(0, Math.min(100, Math.round(analysis.compatibilityScore)));

    // Ensure arrays exist
    analysis.education = analysis.education || [];
    analysis.certifications = analysis.certifications || [];
    analysis.projects = analysis.projects || [];
    analysis.workExperience = analysis.workExperience || [];

    return analysis;
  } catch (error) {
    console.error('CV analysis error:', error);
    throw new Error('Failed to analyze CV');
  }
}
