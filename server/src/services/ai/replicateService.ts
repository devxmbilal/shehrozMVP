import Replicate from 'replicate';

// Model to use - Llama 3 8B Instruct (fast and cheap)
const MODEL = "meta/meta-llama-3-8b-instruct";

// Get Replicate client (lazy initialization to ensure env is loaded)
function getReplicateClient(): Replicate {
    const rawToken = process.env.REPLICATE_API_TOKEN;
    const token = rawToken ? rawToken.trim() : null;

    console.log('🔑 Replicate Auth Check:');
    console.log('   - Raw token length:', rawToken ? rawToken.length : 0);
    console.log('   - Trimmed token length:', token ? token.length : 0);
    console.log('   - Token prefix:', token ? token.substring(0, 5) + '...' : 'NONE');

    if (!token) {
        throw new Error('REPLICATE_API_TOKEN not configured');
    }
    return new Replicate({ auth: token });
}

interface LlamaResponse {
    output: string[];
}

/**
 * Generate text using Llama 3 via Replicate
 */
export async function generateWithLlama(prompt: string, maxTokens: number = 2048): Promise<string> {
    try {
        console.log('🦙 Calling Llama 3 via Replicate...');

        const replicate = getReplicateClient();

        const output = await replicate.run(MODEL, {
            input: {
                prompt: prompt,
                max_tokens: maxTokens,
                temperature: 0.7,
                top_p: 0.9,
                system_prompt: "You are a helpful AI assistant specialized in HR and recruitment. Always respond with valid JSON when asked for JSON output."
            }
        }) as string[];

        // Replicate returns an array of strings, join them
        const result = Array.isArray(output) ? output.join('') : String(output);
        console.log('✅ Llama response received');
        return result;
    } catch (error: any) {
        console.error('❌ Llama API error:', error.message);
        throw error;
    }
}

/**
 * Generate MCQ questions using Llama
 */
export async function generateMCQsWithLlama(
    jobTitle: string,
    jobDescription: string,
    difficulty: 'easy' | 'hard',
    count: number
): Promise<any[]> {
    const prompt = `Generate ${count} multiple choice questions for a ${jobTitle} position.
Job Description: ${jobDescription}
Difficulty: ${difficulty}

Requirements:
- Each question should test relevant skills for this role
- Include 4 options (A, B, C, D) for each question
- Only one option should be correct
- For ${difficulty} difficulty, make questions ${difficulty === 'easy' ? 'straightforward and fundamental' : 'complex and challenging'}

IMPORTANT: Return ONLY a valid JSON array, no other text. Format:
[
  {
    "question": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": 0,
    "difficulty": "${difficulty}"
  }
]

correctAnswer is the index (0-3) of the correct option.
Generate exactly ${count} questions. Return ONLY the JSON array, nothing else.`;

    try {
        const response = await generateWithLlama(prompt, 4096);

        // Extract JSON from response
        const jsonMatch = response.match(/\[[\s\S]*\]/);
        if (!jsonMatch) {
            console.error('No JSON array found in response:', response.substring(0, 500));
            throw new Error('Invalid response format');
        }

        const questions = JSON.parse(jsonMatch[0]);

        // Validate and clean questions
        const validQuestions = questions.slice(0, count).map((q: any, idx: number) => ({
            question: q.question || `Question ${idx + 1}`,
            options: Array.isArray(q.options) && q.options.length === 4
                ? q.options
                : ['Option A', 'Option B', 'Option C', 'Option D'],
            correctAnswer: typeof q.correctAnswer === 'number' && q.correctAnswer >= 0 && q.correctAnswer <= 3
                ? q.correctAnswer
                : 0,
            difficulty: difficulty
        }));

        console.log(`✅ Generated ${validQuestions.length} MCQs with Llama`);
        return validQuestions;
    } catch (error: any) {
        console.error('❌ MCQ generation failed:', error.message);
        throw error;
    }
}

/**
 * Analyze CV against Job Description using Llama
 */
export async function analyzeCVWithLlama(
    cvText: string,
    jobTitle: string,
    jobDescription: string,
    requiredSkills: string[]
): Promise<any> {
    const prompt = `Analyze this CV against the job requirements and provide a detailed assessment.

JOB TITLE: ${jobTitle}

JOB DESCRIPTION:
${jobDescription}

REQUIRED SKILLS: ${requiredSkills.join(', ')}

CANDIDATE CV:
${cvText}

Analyze the CV and return ONLY a valid JSON object with this exact structure:
{
  "overallScore": 75,
  "recommendation": "RECOMMEND" or "CONSIDER" or "NOT_RECOMMENDED",
  "summary": "Brief 2-3 sentence summary of the candidate",
  "technicalFit": {
    "score": 80,
    "matchedSkills": ["skill1", "skill2"],
    "missingSkills": ["skill3"],
    "analysis": "Brief analysis"
  },
  "experienceQuality": {
    "score": 70,
    "yearsOfExperience": 5,
    "relevantExperience": "Description of relevant experience",
    "analysis": "Brief analysis"
  },
  "culturalFit": {
    "score": 75,
    "analysis": "Brief analysis"
  },
  "redFlags": ["Any concerns"],
  "strengths": ["Key strengths"],
  "interviewQuestions": ["Suggested question 1", "Suggested question 2"]
}

Return ONLY the JSON object, no other text.`;

    try {
        const response = await generateWithLlama(prompt, 2048);

        // Extract JSON from response
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error('Invalid response format');
        }

        const analysis = JSON.parse(jsonMatch[0]);
        console.log('✅ CV analyzed with Llama');
        return analysis;
    } catch (error: any) {
        console.error('❌ CV analysis failed:', error.message);
        // Return default analysis on error
        return {
            overallScore: 50,
            recommendation: 'CONSIDER',
            summary: 'Unable to fully analyze CV. Manual review recommended.',
            technicalFit: { score: 50, matchedSkills: [], missingSkills: requiredSkills, analysis: 'Analysis pending' },
            experienceQuality: { score: 50, yearsOfExperience: 0, relevantExperience: 'Unknown', analysis: 'Analysis pending' },
            culturalFit: { score: 50, analysis: 'Analysis pending' },
            redFlags: [],
            strengths: [],
            interviewQuestions: []
        };
    }
}

/**
 * Generate Job Description using Llama
 */
export async function generateJDWithLlama(
    jobTitle: string,
    industry: string,
    seniority: string,
    location: string,
    additionalContext?: string
): Promise<string> {
    const prompt = `Write a professional job description for the following position:

Job Title: ${jobTitle}
Industry: ${industry}
Seniority Level: ${seniority}
Location: ${location}
${additionalContext ? `Additional Context: ${additionalContext}` : ''}

Create a compelling job description that includes:
1. Brief company introduction (2-3 sentences)
2. Role overview
3. Key responsibilities (5-7 bullet points)
4. Required qualifications
5. Preferred qualifications
6. What we offer

Write in a professional but engaging tone. Return only the job description text, no JSON.`;

    try {
        const response = await generateWithLlama(prompt, 1500);
        console.log('✅ JD generated with Llama');
        return response.trim();
    } catch (error: any) {
        console.error('❌ JD generation failed:', error.message);
        throw error;
    }
}
