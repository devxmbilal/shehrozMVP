import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function generateInterviewQuestions(
    jobDescription: string,
    candidateCV: string
): Promise<string[]> {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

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

    try {
        const result = await model.generateContent(prompt);
        let responseText = result.response.text();

        // Clean up response
        responseText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

        const questions: string[] = JSON.parse(responseText);
        return questions.slice(0, 10);
    } catch (error) {
        console.error('Gemini question generation error:', error);
        throw new Error('Failed to generate interview questions');
    }
}

export async function getAnswerPointers(question: string, jobDescription: string): Promise<string> {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    const prompt = `As an expert interviewer, provide bullet points on what an ideal answer should include for this interview question.

Question: ${question}

Job Context: ${jobDescription.substring(0, 500)}...

Provide 4-5 bullet points of what to look for in a strong answer. Be concise and practical.`;

    try {
        const result = await model.generateContent(prompt);
        return result.response.text();
    } catch (error) {
        console.error('Gemini answer pointers error:', error);
        throw new Error('Failed to generate answer pointers');
    }
}
