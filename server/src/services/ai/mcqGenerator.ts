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
        console.log('⚠️ No AI API key configured, using mock questions');
        return generateMockMCQs(jobTitle, difficulty, count);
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
        return generateMockMCQs(jobTitle, difficulty, count);
    }
}

// Mock MCQs for testing when AI is not available
function generateMockMCQs(jobTitle: string, difficulty: 'easy' | 'hard', count: number): IMCQ[] {
    const mockQuestions: IMCQ[] = [];

    const easyTemplates = [
        { q: `What is the primary responsibility of a ${jobTitle}?`, options: ['Managing projects', 'Writing code', 'Customer support', 'All of the above'], correct: 3 },
        { q: 'What does API stand for?', options: ['Application Programming Interface', 'Advanced Program Integration', 'Application Process Integration', 'Advanced Programming Interface'], correct: 0 },
        { q: 'Which is a version control system?', options: ['Git', 'Node.js', 'MongoDB', 'React'], correct: 0 },
        { q: 'What is the purpose of testing?', options: ['To find bugs', 'To write documentation', 'To deploy code', 'To design UI'], correct: 0 },
        { q: 'What is agile methodology?', options: ['A programming language', 'An iterative development approach', 'A testing framework', 'A database system'], correct: 1 },
        { q: 'Which is NOT a programming paradigm?', options: ['Object-Oriented', 'Functional', 'Procedural', 'Triangular'], correct: 3 },
        { q: 'What is a database?', options: ['A place to store data', 'A programming language', 'A design tool', 'A testing framework'], correct: 0 },
        { q: 'What does HTML stand for?', options: ['HyperText Markup Language', 'High Tech Modern Language', 'Home Tool Markup Language', 'HyperText Machine Language'], correct: 0 },
        { q: 'What is the purpose of CSS?', options: ['Adding behavior', 'Styling web pages', 'Server-side logic', 'Database management'], correct: 1 },
        { q: 'What is a function in programming?', options: ['A reusable block of code', 'A type of variable', 'A database table', 'A CSS property'], correct: 0 },
    ];

    const hardTemplates = [
        { q: `In a complex ${jobTitle} scenario, how would you handle competing priorities?`, options: ['Ignore some tasks', 'Prioritize based on business impact', 'Work overtime always', 'Delegate everything'], correct: 1 },
        { q: 'What is the time complexity of binary search?', options: ['O(n)', 'O(log n)', 'O(n²)', 'O(1)'], correct: 1 },
        { q: 'Which design pattern is used for creating objects?', options: ['Singleton', 'Observer', 'Factory', 'Strategy'], correct: 2 },
        { q: 'What is the CAP theorem in distributed systems?', options: ['Cache, API, Performance', 'Consistency, Availability, Partition tolerance', 'Code, Architecture, Process', 'Control, Access, Privacy'], correct: 1 },
        { q: 'Which protocol is stateless?', options: ['FTP', 'HTTP', 'SMTP', 'TCP'], correct: 1 },
        { q: 'What is microservices architecture?', options: ['Monolithic application', 'Small independent services', 'Client-server model', 'Peer-to-peer network'], correct: 1 },
        { q: 'What is the purpose of load balancing?', options: ['Reduce memory usage', 'Distribute traffic across servers', 'Encrypt data', 'Compress files'], correct: 1 },
        { q: 'What is race condition?', options: ['Fast code execution', 'Concurrent access issue', 'Network latency', 'Memory leak'], correct: 1 },
        { q: 'What is continuous integration?', options: ['Manual deployment', 'Automatic code integration and testing', 'Code review process', 'Version control'], correct: 1 },
        { q: 'What is OAuth used for?', options: ['Data encryption', 'Authorization', 'Data compression', 'Load balancing'], correct: 1 },
    ];

    const templates = difficulty === 'easy' ? easyTemplates : hardTemplates;

    for (let i = 0; i < Math.min(count, templates.length); i++) {
        const template = templates[i];
        mockQuestions.push({
            question: template.q,
            options: template.options,
            correctAnswer: template.correct,
            difficulty: difficulty,
        });
    }

    // Shuffle for randomness
    return mockQuestions.sort(() => Math.random() - 0.5);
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
