import { GoogleGenerativeAI } from '@google/generative-ai';
import { getActiveAIProviders } from '../aiConfig';

// Helper for delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function getGeminiModel() {
    const providers = await getActiveAIProviders();
    const geminiProvider = providers.find(p => p.provider === 'gemini');

    if (!geminiProvider) {
        throw new Error('No active Gemini provider configured');
    }

    const genAI = new GoogleGenerativeAI(geminiProvider.apiKey);
    return genAI.getGenerativeModel({ model: geminiProvider.model || 'gemini-2.0-flash' });
}

async function withRetry<T>(operation: () => Promise<T>, retries = 3): Promise<T> {
    for (let i = 0; i < retries; i++) {
        try {
            return await operation();
        } catch (error: any) {
            const isRateLimit =
                error.status === 429 ||
                error.statusCode === 429 ||
                error.message?.includes('429') ||
                error.message?.includes('quota') ||
                error.statusText === 'Too Many Requests' ||
                (error.errorDetails && Array.isArray(error.errorDetails) && error.errorDetails.some((d: any) => d['@type']?.includes('QuotaFailure')));

            if (isRateLimit && i < retries - 1) {
                const waitTime = Math.pow(2, i) * 2000;
                console.warn(`⚠️ Gemini Question Gen rate limit hit. Retrying in ${waitTime}ms...`);
                await delay(waitTime);
                continue;
            }
            throw error;
        }
    }
    throw new Error('Gemini Question Gen failed after retries');
}

export async function generateInterviewQuestions(
    jobDescription: string,
    candidateCV: string
): Promise<string[]> {
    const model = await getGeminiModel();

    const prompt = `You are an expert interviewer. Generate interview questions for a candidate based on the job and their CV.

JOB DESCRIPTION:
${jobDescription}

CANDIDATE CV:
${candidateCV}

Generate 10 high-quality interview questions:
- 3 Technical questions (specific to role requirements)
- 3 Behavioral questions (STAR format - about past experiences)
- 2 Leadership/Problem-solving questions
- 2 Role-specific functional questions

Return ONLY a JSON array of strings with the questions, no other text:
["Question 1?", "Question 2?", ...]`;

    return withRetry(async () => {
        const result = await model.generateContent(prompt);
        let responseText = result.response.text();
        responseText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        const questions: string[] = JSON.parse(responseText);
        return questions.slice(0, 10);
    });
}

export async function getAnswerPointers(question: string, jobDescription: string): Promise<string> {
    const model = await getGeminiModel();

    const prompt = `As an expert interviewer, provide bullet points on what an ideal answer should include for this interview question.

Question: ${question}

Job Context: ${jobDescription.substring(0, 500)}...

Provide 4-5 bullet points of what to look for in a strong answer. Be concise and practical.`;

    return withRetry(async () => {
        const result = await model.generateContent(prompt);
        return result.response.text();
    });
}
