import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

interface CVAnalysisResult {
    compatibilityScore: number;
    executiveSummary: string;
    email?: string;
    name?: string;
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
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    const prompt = `You are an expert HR analyst and recruiter. Analyze this CV against the job description and provide a high-precision, multi-dimensional evaluation.

JOB DESCRIPTION:
${jobDescription}

CANDIDATE CV:
${cvText}

Provide your analysis in the following JSON format (respond with ONLY valid JSON, no markdown):
{
  "name": "Extracted Full Name",
  "email": "Extracted Email Address",
  "compatibilityScore": <number 0-100 based on weighted average>,
  "executiveSummary": "<2-3 sentence executive synthesis of candidate fit>",
  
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

IMPORTANT: Respond with ONLY the JSON object. Do not include markdown formatting or extra text.`;

    try {
        const result = await model.generateContent(prompt);
        let responseText = result.response.text();

        // Clean up response - remove markdown code blocks if present
        responseText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

        const analysis: CVAnalysisResult = JSON.parse(responseText);

        // Validate and clamp score
        analysis.compatibilityScore = Math.max(0, Math.min(100, Math.round(analysis.compatibilityScore)));

        return analysis;
    } catch (error) {
        console.error('Gemini CV analysis error:', error);
        throw new Error('Failed to analyze CV');
    }
}
