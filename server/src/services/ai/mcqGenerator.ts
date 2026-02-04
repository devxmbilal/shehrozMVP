import { GoogleGenerativeAI } from '@google/generative-ai';
import { SystemConfig } from '../../models';
import { IMCQ } from '../../models/Assessment';
import { generateMCQsWithLlama } from './replicateService';

// Get AI configuration from database or env
async function getAIConfig() {
    try {
        const config = await SystemConfig.findOne({ key: 'main' });

        // Check if there's a valid Gemini configuration in DB
        if (config?.aiProviders?.length) {
            const geminiConfig = config.aiProviders.find(
                (c: any) => c.provider === 'gemini' && c.isActive && c.apiKey
            );
            if (geminiConfig) {
                return {
                    provider: 'gemini',
                    apiKey: geminiConfig.apiKey,
                    model: geminiConfig.model || 'gemini-1.5-flash',
                };
            }
        }

        // Fallback to environment variable
        return {
            provider: 'gemini',
            apiKey: process.env.GEMINI_API_KEY || '',
            model: 'gemini-1.5-flash',
        };
    } catch (error) {
        console.error('Error getting AI config:', error);
        return {
            provider: 'gemini',
            apiKey: process.env.GEMINI_API_KEY || '',
            model: 'gemini-1.5-flash',
        };
    }
}

// Sleep function for retry delay
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Helper to parse and validate MCQ JSON responses
function parseAndValidateMCQs(response: string, difficulty: 'easy' | 'hard', count: number): IMCQ[] {
    try {
        // Clean up response
        let jsonStr = response.trim();
        
        // Remove markdown code blocks if present
        if (jsonStr.startsWith('```json')) {
            jsonStr = jsonStr.replace(/```json\n?/, '').replace(/```$/, '');
        } else if (jsonStr.startsWith('```')) {
            jsonStr = jsonStr.replace(/```\n?/, '').replace(/```$/, '');
        }
        
        // Extract JSON array if there's other text
        const jsonMatch = jsonStr.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
            jsonStr = jsonMatch[0];
        }
        
        jsonStr = jsonStr.trim();
        const questions: IMCQ[] = JSON.parse(jsonStr);
        
        // Validate and sanitize
        return questions.slice(0, count).map(q => ({
            question: q.question || '',
            options: Array.isArray(q.options) ? q.options.slice(0, 4) : [],
            correctAnswer: typeof q.correctAnswer === 'number' ? Math.min(Math.max(q.correctAnswer, 0), 3) : 0,
            difficulty: difficulty,
        }));
    } catch (error) {
        console.error('Failed to parse MCQ response:', error);
        return [];
    }
}

// Generate MCQs - Try LongCat first, then Replicate, then Gemini, then fallback
export async function generateMCQs(
    jobTitle: string,
    jobDescription: string,
    difficulty: 'easy' | 'hard',
    count: number = 10
): Promise<IMCQ[]> {

    const difficultyDesc = difficulty === 'easy'
        ? 'basic, fundamental concepts that any qualified candidate should know'
        : 'advanced, challenging technical questions that test deep expertise';

    const mcqPrompt = `You are an expert technical interviewer. Generate ${count} unique multiple choice questions for a "${jobTitle}" position.

Job Description:
${jobDescription || 'General ' + jobTitle + ' role responsibilities'}

Requirements:
- Difficulty level: ${difficulty.toUpperCase()} (${difficultyDesc})
- Each question must have exactly 4 options (A, B, C, D)
- Only one correct answer per question
- Questions should be relevant to the job role and practical skills
- ${difficulty === 'hard' ? 'Include scenario-based and problem-solving questions' : 'Focus on fundamental concepts and definitions'}
- Make questions unique and different from each other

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

IMPORTANT: Return ONLY the JSON array, no markdown, no explanation, no code blocks.`;

    // Try LongCat FIRST if API key is available
    if (process.env.LONGCAT_API_KEY) {
        try {
            console.log('🐱 Trying LongCat-Flash-Chat for MCQ generation...');
            const { generateWithLongCat } = await import('./longcatService');
            const response = await generateWithLongCat(mcqPrompt, 4000);
            const questions = parseAndValidateMCQs(response, difficulty, count);
            if (questions.length > 0) {
                console.log(`✅ Successfully generated ${questions.length} MCQs via LongCat`);
                return questions;
            }
        } catch (error: any) {
            console.warn('⚠️ LongCat failed:', error.message);
        }
    }

    // Try Replicate (Llama) as second option
    if (process.env.REPLICATE_API_TOKEN) {
        try {
            console.log('🦙 Trying Replicate (Llama 3)...');
            const llamaQuestions = await generateMCQsWithLlama(jobTitle, jobDescription, difficulty, count);
            if (llamaQuestions && llamaQuestions.length > 0) {
                return llamaQuestions as IMCQ[];
            }
        } catch (error: any) {
            console.warn('⚠️ Replicate failed:', error.message);
            console.log('🔄 Falling back to Gemini...');
        }
    }

    // Try Gemini as fallback
    const config = await getAIConfig();

    if (!config.apiKey) {
        console.warn('⚠️ No AI API key configured! Using fallback questions.');
        return generateFallbackMCQs(jobTitle, difficulty, count);
    }

    const maxRetries = 3;
    let lastError: any = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            console.log(`🔄 Generating MCQs (Attempt ${attempt}/${maxRetries})...`);

            const genAI = new GoogleGenerativeAI(config.apiKey);
            const model = genAI.getGenerativeModel({ model: config.model });

            const difficultyDesc = difficulty === 'easy'
                ? 'basic, fundamental concepts that any qualified candidate should know'
                : 'advanced, challenging technical questions that test deep expertise';

            const prompt = `You are an expert technical interviewer. Generate ${count} unique multiple choice questions for a "${jobTitle}" position.

Job Description:
${jobDescription || 'General ' + jobTitle + ' role responsibilities'}

Requirements:
- Difficulty level: ${difficulty.toUpperCase()} (${difficultyDesc})
- Each question must have exactly 4 options (A, B, C, D)
- Only one correct answer per question
- Questions should be relevant to the job role and practical skills
- ${difficulty === 'hard' ? 'Include scenario-based and problem-solving questions' : 'Focus on fundamental concepts and definitions'}
- Make questions unique and different from each other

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

IMPORTANT: Return ONLY the JSON array, no markdown, no explanation, no code blocks.`;

            const result = await model.generateContent(prompt);
            const responseText = result.response.text();

            // Clean up response
            let jsonStr = responseText.trim();

            // Remove markdown code blocks if present
            if (jsonStr.startsWith('```json')) {
                jsonStr = jsonStr.replace(/```json\n?/, '').replace(/```$/, '');
            } else if (jsonStr.startsWith('```')) {
                jsonStr = jsonStr.replace(/```\n?/, '').replace(/```$/, '');
            }

            // Trim any remaining whitespace
            jsonStr = jsonStr.trim();

            const questions: IMCQ[] = JSON.parse(jsonStr);

            // Validate and sanitize
            const validQuestions = questions.slice(0, count).map(q => ({
                question: q.question || '',
                options: Array.isArray(q.options) ? q.options.slice(0, 4) : [],
                correctAnswer: typeof q.correctAnswer === 'number' ? Math.min(Math.max(q.correctAnswer, 0), 3) : 0,
                difficulty: difficulty,
            }));

            console.log(`✅ Successfully generated ${validQuestions.length} MCQs via AI`);
            return validQuestions;

        } catch (error: any) {
            lastError = error;
            console.error(`❌ Attempt ${attempt} failed:`, error.message || error);

            // Check if it's a rate limit error
            if (error.message?.includes('429') || error.message?.includes('quota') || error.message?.includes('rate')) {
                console.log('⏳ Rate limited. Waiting before retry...');
                await sleep(2000 * attempt); // Exponential backoff: 2s, 4s, 6s
            } else if (error.message?.includes('JSON')) {
                // JSON parse error - try again with fresh request
                console.log('🔄 JSON parse error. Retrying...');
                await sleep(1000);
            } else {
                // Other errors - wait a bit and retry
                await sleep(1000 * attempt);
            }
        }
    }

    // All retries failed - use fallback
    console.warn('⚠️ AI generation failed after all retries. Using fallback questions.');
    console.error('Last error:', lastError?.message || lastError);
    return generateFallbackMCQs(jobTitle, difficulty, count);
}

// Job-specific fallback MCQs when AI is unavailable
function generateFallbackMCQs(jobTitle: string, difficulty: 'easy' | 'hard', count: number): IMCQ[] {
    // Create more job-specific questions based on common tech roles
    const lowerTitle = jobTitle.toLowerCase();

    let questions: IMCQ[] = [];

    // Tech-specific questions
    if (lowerTitle.includes('developer') || lowerTitle.includes('engineer') || lowerTitle.includes('programmer')) {
        questions = [
            {
                question: `What is the most important practice in software development for ${jobTitle}?`,
                options: ['Writing code without testing', 'Code reviews and testing', 'Skipping documentation', 'Working in isolation'],
                correctAnswer: 1,
                difficulty: difficulty
            },
            {
                question: 'What does "Clean Code" mean?',
                options: ['Code with no bugs', 'Readable and maintainable code', 'Compressed code', 'Code without comments'],
                correctAnswer: 1,
                difficulty: difficulty
            },
            {
                question: 'What is version control used for?',
                options: ['Tracking software versions only', 'Managing and tracking code changes', 'Compiling code faster', 'Debugging software'],
                correctAnswer: 1,
                difficulty: difficulty
            },
            {
                question: 'What is the purpose of code refactoring?',
                options: ['Add new features', 'Improve code structure without changing behavior', 'Delete old code', 'Speed up development'],
                correctAnswer: 1,
                difficulty: difficulty
            },
            {
                question: 'What is an API?',
                options: ['A programming language', 'An interface for software to communicate', 'A database', 'A web browser'],
                correctAnswer: 1,
                difficulty: difficulty
            },
        ];
    } else if (lowerTitle.includes('mern') || lowerTitle.includes('full stack') || lowerTitle.includes('web')) {
        questions = [
            {
                question: 'What does MERN stack stand for?',
                options: ['MongoDB, Express, React, Node', 'MySQL, Express, React, Nginx', 'MongoDB, Ember, React, Node', 'MongoDB, Express, Ruby, Node'],
                correctAnswer: 0,
                difficulty: difficulty
            },
            {
                question: 'What is React used for?',
                options: ['Backend development', 'Building user interfaces', 'Database management', 'Server configuration'],
                correctAnswer: 1,
                difficulty: difficulty
            },
            {
                question: 'What is Node.js?',
                options: ['A database', 'A JavaScript runtime environment', 'A CSS framework', 'A web browser'],
                correctAnswer: 1,
                difficulty: difficulty
            },
            {
                question: 'What is MongoDB?',
                options: ['A SQL database', 'A NoSQL document database', 'A programming language', 'A web framework'],
                correctAnswer: 1,
                difficulty: difficulty
            },
            {
                question: 'What is Express.js used for?',
                options: ['Frontend styling', 'Backend web framework', 'State management', 'Database queries'],
                correctAnswer: 1,
                difficulty: difficulty
            },
        ];
    } else if (lowerTitle.includes('devops') || lowerTitle.includes('cloud') || lowerTitle.includes('infrastructure')) {
        questions = [
            {
                question: 'What is CI/CD?',
                options: ['Code Integration/Code Delivery', 'Continuous Integration/Continuous Deployment', 'Cloud Infrastructure/Cloud Deployment', 'Container Installation/Container Development'],
                correctAnswer: 1,
                difficulty: difficulty
            },
            {
                question: 'What is Docker used for?',
                options: ['Version control', 'Containerization of applications', 'Code editing', 'Database management'],
                correctAnswer: 1,
                difficulty: difficulty
            },
            {
                question: 'What is Kubernetes?',
                options: ['A programming language', 'Container orchestration platform', 'A code editor', 'A database'],
                correctAnswer: 1,
                difficulty: difficulty
            },
            {
                question: 'What is Infrastructure as Code (IaC)?',
                options: ['Writing code for applications', 'Managing infrastructure through code/scripts', 'Building websites', 'Debugging software'],
                correctAnswer: 1,
                difficulty: difficulty
            },
            {
                question: 'What is the purpose of load balancing?',
                options: ['Increase code complexity', 'Distribute traffic across servers', 'Slow down applications', 'Store data'],
                correctAnswer: 1,
                difficulty: difficulty
            },
        ];
    }

    // Add generic professional questions
    const genericQuestions: IMCQ[] = [
        {
            question: `What is the most important skill for a ${jobTitle} role?`,
            options: ['Technical expertise only', 'Communication only', 'Problem solving only', 'All of the above combined'],
            correctAnswer: 3,
            difficulty: difficulty
        },
        {
            question: 'How do you approach a challenging problem at work?',
            options: ['Ignore it', 'Break it into smaller parts and solve systematically', 'Ask someone else to solve it entirely', 'Wait for it to resolve itself'],
            correctAnswer: 1,
            difficulty: difficulty
        },
        {
            question: 'What is effective teamwork?',
            options: ['Working alone always', 'Collaborating and communicating with team', 'Competing with colleagues', 'Avoiding meetings'],
            correctAnswer: 1,
            difficulty: difficulty
        },
        {
            question: 'How do you prioritize tasks?',
            options: ['Do the easiest first', 'By urgency and importance', 'Randomly', 'Based on personal preference only'],
            correctAnswer: 1,
            difficulty: difficulty
        },
        {
            question: 'What does continuous learning mean in your field?',
            options: ['Stopping learning after getting a job', 'Always improving and updating skills', 'Only learning during official training', 'Avoiding new technologies'],
            correctAnswer: 1,
            difficulty: difficulty
        },
        {
            question: 'How do you handle constructive feedback?',
            options: ['Ignore it completely', 'Get defensive', 'Learn and improve from it', 'Argue about it'],
            correctAnswer: 2,
            difficulty: difficulty
        },
        {
            question: 'What is time management?',
            options: ['Working overtime always', 'Efficiently allocating time to tasks', 'Skipping all breaks', 'Multitasking everything at once'],
            correctAnswer: 1,
            difficulty: difficulty
        },
        {
            question: 'What makes a good team member?',
            options: ['Taking all credit for work', 'Supporting and collaborating with others', 'Working independently only', 'Avoiding responsibility'],
            correctAnswer: 1,
            difficulty: difficulty
        },
        {
            question: 'How do you stay updated in your field?',
            options: ['Ignore new trends', 'Read articles, take courses, attend conferences', 'Only rely on past knowledge', 'Avoid learning new tools'],
            correctAnswer: 1,
            difficulty: difficulty
        },
        {
            question: 'What is professional communication?',
            options: ['Using slang always', 'Clear, respectful, and timely messaging', 'Avoiding emails', 'Only verbal communication'],
            correctAnswer: 1,
            difficulty: difficulty
        },
    ];

    // Combine role-specific with generic questions
    const allQuestions = [...questions, ...genericQuestions];

    // Shuffle and return requested count
    const shuffled = allQuestions.sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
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
