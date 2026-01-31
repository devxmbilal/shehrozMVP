import { GoogleGenerativeAI } from '@google/generative-ai';
import { SystemConfig } from '../../models';
import { IMCQ } from '../../models/Assessment';

// Get AI configuration
async function getAIConfig() {
    const config = await SystemConfig.findOne();
    return {
        provider: config?.aiProvider || 'gemini',
        apiKey: config?.geminiApiKey || process.env.GEMINI_API_KEY || '',
    };
}

// Generate MCQs using Gemini
export async function generateMCQs(
    jobTitle: string,
    jobDescription: string,
    difficulty: 'easy' | 'hard',
    count: number = 10
): Promise<IMCQ[]> {
    const config = await getAIConfig();

    if (!config.apiKey) {
        console.error('⚠️ No AI API key configured!');
        throw new Error('AI API key is missing. Cannot generate questions.');
    }

    try {
        const genAI = new GoogleGenerativeAI(config.apiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

        const difficultyDesc = difficulty === 'easy'
            ? 'basic, fundamental concepts that any qualified candidate should know'
            : 'advanced, challenging technical questions that test deep expertise';

        const prompt = `You are an expert technical interviewer. Generate ${count} multiple choice questions for a "${jobTitle}" position.

Job Description:
${jobDescription}

Requirements:
- Difficulty level: ${difficulty.toUpperCase()} (${difficultyDesc})
- Each question must have exactly 4 options (A, B, C, D)
- Only one correct answer per question
- Questions should be relevant to the job role
- ${difficulty === 'hard' ? 'Include scenario-based and problem-solving questions' : 'Focus on fundamental concepts and definitions'}

Return ONLY a valid JSON array with this exact structure:
[
  {
    "question": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": 0,
    "difficulty": "${difficulty}"
  }
]

where correctAnswer is the index (0-3) of the correct option.

IMPORTANT: Return ONLY the JSON array, no markdown, no explanation.`;

        const result = await model.generateContent(prompt);
        const responseText = result.response.text();

        // Clean up response
        let jsonStr = responseText.trim();
        if (jsonStr.startsWith('```json')) {
            jsonStr = jsonStr.replace(/```json\n?/, '').replace(/```$/, '');
        } else if (jsonStr.startsWith('```')) {
            jsonStr = jsonStr.replace(/```\n?/, '').replace(/```$/, '');
        }

        const questions: IMCQ[] = JSON.parse(jsonStr);

        // Validate and sanitize
        return questions.slice(0, count).map(q => ({
            question: q.question || '',
            options: Array.isArray(q.options) ? q.options.slice(0, 4) : [],
            correctAnswer: typeof q.correctAnswer === 'number' ? Math.min(Math.max(q.correctAnswer, 0), 3) : 0,
            difficulty: difficulty,
        }));

    } catch (error) {
        console.error('❌ AI MCQ generation failed:', error);
        throw new Error('Failed to generate assessment questions via AI.');
    }
}

// Calculate score from answers
export function calculateScore(
    questions: IMCQ[],
    answers: Map<string, number> | Record<string, number>
): { score: number; percentage: number; totalQuestions: number } {
    let score = 0;
    const totalQuestions = questions.length;

    // Convert to regular object if Map
    const answersObj = answers instanceof Map
        ? Object.fromEntries(answers)
        : answers;

    questions.forEach((q, index) => {
        const userAnswer = answersObj[index.toString()];
        if (userAnswer !== undefined && userAnswer === q.correctAnswer) {
            score++;
        }
    });

    const percentage = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;

    return { score, percentage, totalQuestions };
}
