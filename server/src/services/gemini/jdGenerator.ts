import { GoogleGenerativeAI } from '@google/generative-ai';
import OpenAI from 'openai';
import { getActiveAIProviders, AIProvider } from '../aiConfig';

interface JDInput {
    role: string;
    industry: string;
    seniority: string;
    orgType: string;
    location?: string;
}

interface GeneratedJD {
    description: string;
    requirements: {
        education: string[];
        experience: string[];
        skills: string[];
        certifications: string[];
    };
}

function buildPrompt(input: JDInput): string {
    return `You are an expert HR consultant following SHRM/CIPD standards. Create a comprehensive, performance-driven and competency-based job description.

Role: ${input.role}
Industry: ${input.industry}
Seniority Level: ${input.seniority}
Organization Type: ${input.orgType}
${input.location ? `Location: ${input.location}` : ''}

Generate a professional job description that includes:

1. **Position Purpose** (2-3 sentences explaining the role's impact)
2. **Key Responsibilities** (6-8 bullet points, action-oriented)
3. **Required Qualifications**
   - Education requirements
   - Experience (years and type)
   - Technical skills
   - Certifications (if applicable)
4. **Preferred Qualifications** (nice-to-haves)
5. **Competencies**
   - Technical competencies (3-4)
   - Behavioral competencies (3-4)
6. **Key Performance Indicators (KPIs)** (4-5 measurable outcomes)
7. **Reporting Structure** (who this role reports to based on seniority)

Format the response as a clean, professional job description ready for posting.
At the end, provide a JSON block with parsed requirements in this format:
\`\`\`json
{
  "education": ["requirement 1", "requirement 2"],
  "experience": ["requirement 1", "requirement 2"],
  "skills": ["skill 1", "skill 2"],
  "certifications": ["cert 1"]
}
\`\`\``;
}

function parseResponse(response: string): GeneratedJD {
    // Extract JSON requirements
    const jsonMatch = response.match(/```json\n([\s\S]*?)\n```/);
    let requirements = {
        education: [] as string[],
        experience: [] as string[],
        skills: [] as string[],
        certifications: [] as string[],
    };

    if (jsonMatch) {
        try {
            requirements = JSON.parse(jsonMatch[1]);
        } catch (e) {
            console.error('Failed to parse requirements JSON:', e);
        }
    }

    // Remove JSON block from description
    const description = response.replace(/```json[\s\S]*?```/g, '').trim();

    return { description, requirements };
}

// Helper for delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function withRetry<T>(
    operation: () => Promise<T>,
    providerName: string,
    retries = 3
): Promise<T> {
    for (let i = 0; i < retries; i++) {
        try {
            return await operation();
        } catch (error: any) {
            console.warn(`${providerName} attempt ${i + 1} failed:`, error.message || error);

            const isRateLimit =
                error.status === 429 ||
                error.statusCode === 429 ||
                error.message?.includes('429') ||
                error.message?.includes('Too Many Requests') ||
                error.message?.includes('quota') ||
                error.statusText === 'Too Many Requests' ||
                (error.errorDetails && Array.isArray(error.errorDetails) && error.errorDetails.some((d: any) => d['@type']?.includes('QuotaFailure')));

            if (isRateLimit && i < retries - 1) {
                const waitTime = Math.pow(2, i) * 2000; // 2s, 4s, 8s
                console.warn(`⚠️ ${providerName} rate limit hit (Attempt ${i + 1}/${retries}). Retrying in ${waitTime}ms...`);
                await delay(waitTime);
                continue;
            }
            throw error;
        }
    }
    throw new Error(`${providerName} failed after ${retries} retries`);
}

async function generateWithGemini(apiKey: string, model: string, prompt: string): Promise<string> {
    const genAI = new GoogleGenerativeAI(apiKey);
    const geminiModel = genAI.getGenerativeModel({ model: model || 'gemini-2.0-flash' });

    return withRetry(async () => {
        const result = await geminiModel.generateContent(prompt);
        return result.response.text();
    }, 'Gemini');
}

async function generateWithOpenAI(apiKey: string, model: string, prompt: string): Promise<string> {
    const openai = new OpenAI({ apiKey });

    return withRetry(async () => {
        const completion = await openai.chat.completions.create({
            model: model || 'gpt-4',
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 4000,
        });
        return completion.choices[0]?.message?.content || '';
    }, 'OpenAI');
}

export async function generateJobDescription(input: JDInput): Promise<GeneratedJD> {
    const providers = await getActiveAIProviders();

    if (providers.length === 0) {
        throw new Error('No active AI providers configured. Please configure AI settings in Super Admin panel.');
    }

    const prompt = buildPrompt(input);
    let lastError: Error | null = null;

    // Try each provider in priority order
    for (const provider of providers) {
        try {
            console.log(`Trying AI provider: ${provider.name} (${provider.provider})`);

            let response: string;
            if (provider.provider === 'gemini') {
                response = await generateWithGemini(provider.apiKey, provider.model, prompt);
            } else if (provider.provider === 'openai') {
                response = await generateWithOpenAI(provider.apiKey, provider.model, prompt);
            } else {
                continue;
            }

            console.log(`Successfully generated JD using ${provider.name}`);
            return parseResponse(response);
        } catch (error) {
            console.error(`${provider.name} JD generation error:`, error);
            lastError = error as Error;
            // Continue to next provider
        }
    }

    // All providers failed
    throw lastError || new Error('Failed to generate job description with all available providers');
}
