import { GoogleGenerativeAI } from '@google/generative-ai';
import OpenAI from 'openai';
import SystemConfig from '../../models/SystemConfig';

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

interface AIProvider {
    provider: 'gemini' | 'openai';
    name: string;
    apiKey: string;
    model: string;
    priority: number;
    isActive: boolean;
}

async function getActiveAIProviders(): Promise<AIProvider[]> {
    try {
        const config = await SystemConfig.findOne({ key: 'main' });
        if (!config || !config.aiProviders) {
            // Fallback to env variables
            const providers: AIProvider[] = [];
            if (process.env.GEMINI_API_KEY) {
                providers.push({
                    provider: 'gemini',
                    name: 'Google Gemini',
                    apiKey: process.env.GEMINI_API_KEY,
                    model: 'gemini-2.0-flash',
                    priority: 1,
                    isActive: true
                });
            }
            if (process.env.OPENAI_API_KEY) {
                providers.push({
                    provider: 'openai',
                    name: 'OpenAI GPT',
                    apiKey: process.env.OPENAI_API_KEY,
                    model: 'gpt-4',
                    priority: 2,
                    isActive: true
                });
            }
            return providers;
        }

        // Filter active providers and sort by priority
        return config.aiProviders
            .filter(p => p.isActive && p.apiKey && p.apiKey.length > 10)
            .sort((a, b) => a.priority - b.priority);
    } catch (error) {
        console.error('Error fetching AI providers:', error);
        return [];
    }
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

async function generateWithGemini(apiKey: string, model: string, prompt: string): Promise<string> {
    const genAI = new GoogleGenerativeAI(apiKey);
    const geminiModel = genAI.getGenerativeModel({ model: model || 'gemini-2.0-flash' });
    const result = await geminiModel.generateContent(prompt);
    return result.response.text();
}

async function generateWithOpenAI(apiKey: string, model: string, prompt: string): Promise<string> {
    const openai = new OpenAI({ apiKey });
    const completion = await openai.chat.completions.create({
        model: model || 'gpt-4',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 4000,
    });
    return completion.choices[0]?.message?.content || '';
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
