import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

interface CVAnalysisResult {
    compatibilityScore: number;
    executiveSummary: string;
    aiAnalysis: {
        experienceMatch: string;
        skillsGap: string;
        achievements: string[];
        softSkills: string;
        education: string;
    };
    redFlags: string[];
    suggestedQuestions: {
        technical: string[];
        behavioral: string[];
        leadership: string[];
        functional: string[];
    };
}

export async function analyzeCV(cvText: string, jobDescription: string): Promise<CVAnalysisResult> {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    const prompt = `You are an expert HR analyst and recruiter. Analyze this CV against the job description and provide a comprehensive evaluation.

JOB DESCRIPTION:
${jobDescription}

CANDIDATE CV:
${cvText}

Provide your analysis in the following JSON format (respond with ONLY valid JSON, no markdown):
{
  "compatibilityScore": <number 0-100>,
  "executiveSummary": "<2-3 sentence summary of candidate fit>",
  "aiAnalysis": {
    "experienceMatch": "<detailed analysis of how experience matches requirements>",
    "skillsGap": "<skills the candidate has vs what's missing>",
    "achievements": ["<notable achievement 1>", "<achievement 2>", "<achievement 3>"],
    "softSkills": "<assessment of soft skills evident from CV>",
    "education": "<education relevance assessment>"
  },
  "redFlags": ["<potential concern 1>", "<concern 2>"],
  "suggestedQuestions": {
    "technical": ["<technical question 1>", "<question 2>", "<question 3>", "<question 4>"],
    "behavioral": ["<behavioral question 1>", "<question 2>", "<question 3>", "<question 4>"],
    "leadership": ["<leadership question 1>", "<question 2>", "<question 3>"],
    "functional": ["<functional question 1>", "<question 2>", "<question 3>"]
  }
}

Scoring Guidelines:
- 90-100: Exceptional match, exceeds requirements
- 80-89: Strong match, meets all key requirements
- 70-79: Good match, meets most requirements
- 60-69: Moderate match, has potential but gaps exist
- 50-59: Weak match, significant gaps
- Below 50: Poor match, does not meet core requirements

IMPORTANT: Generate AT LEAST 3-4 questions for EACH category. Do not return empty arrays.`;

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
