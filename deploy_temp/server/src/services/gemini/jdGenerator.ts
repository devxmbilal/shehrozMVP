import { GoogleGenerativeAI } from '@google/generative-ai';
import OpenAI from 'openai';
import { getActiveAIProviders, AIProvider } from '../aiConfig';
import { generateWithLlama } from '../ai/replicateService';

interface JDInput {
    role: string;
    industry: string;
    seniority: string;
    orgType?: string; // Legacy field
    orgStructure?: string;
    orgSize?: string;
    location?: string;
    employmentType?: string;
    usageType?: string;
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
    const isExternal = input.usageType === 'External Job Posting';
    const contextData = `
        - Role Title: "${input.role}"
        - Seniority Level: ${input.seniority}
        - Industry: "${input.industry}"
        - Company Size: ${input.orgSize || 'N/A'}
        - Organizational Structure: ${input.orgStructure || input.orgType || 'N/A'}
        - Location: ${input.location || 'Remote/TBD'}
        - Employment Type: ${input.employmentType || 'Permanent'}
    `;

    if (isExternal) {
        return `As an expert Recruitment Marketing Specialist, create a compelling **External Job Posting** optimized for social media (LinkedIn) and job boards.

        **STRICT GUIDELINES:**
        1. **Format:** Engaging, energetic, and candidate-focused. Use emojis strategically.
        2. **Tone:** Inviting, modern, and persuasive.
        3. **Goal:** To attract top talent by highlighting impact and culture.

        **Context:**
        ${contextData}

        **REQUIRED OUTPUT STRUCTURE:**

        **Headline:**
        🚀 We are Hiring: ${input.role} | ${input.location || 'Global'} 🌏 | ${input.employmentType || 'Permanent'}

        **Introduction:**
        (A hook paragraph describing why this is a great time to join the team and the impact the candidate will have.)

        **🌟 Key Impact Areas:**
        (3-5 bullet points focusing on the "Why" and "What" - exciting projects and responsibilities.)

        **💡 What You Bring:**
        (3-5 bullet points highlighting key skills and mindset required.)

        **🎁 What We Offer:**
        (3-4 bullet points highlighting benefits, culture, flexibility, or growth opportunities.)

        **✅ Requirements:**
        (Brief list of must-have qualifications.)

        #${input.role.replace(/\s+/g, '')} #${input.industry.replace(/\s+/g, '').replace(/[^a-zA-Z0-9]/g, '')} #Hiring #CareerOpportunity

        At the end, provide a JSON block with parsed requirements in this format:
        \`\`\`json
        {
          "education": ["requirement 1"],
          "experience": ["requirement 1"],
          "skills": ["skill 1"],
          "certifications": ["cert 1"]
        }
        \`\`\``;
    }

    // Default: Internal Corporate JD
    return `You are an expert HR Specialist and Organizational Development Consultant. 
    Your task is to create a formal **Internal Corporate Job Description (JD)** document.

    **CRITICAL FORMATTING RULES:**
    1. **PLAIN TEXT ONLY:** Do NOT use Markdown syntax for the main body. No '**' for bold, no '##' for headers.
    2. **NO ASTERISKS OR DASHES:** Use the bullet character '•' for all lists.
    3. **PROFESSIONAL LAYOUT:** Use UPPERCASE HEADERS for sections followed by a colon. Use clear vertical spacing.

    **Context:**
    ${contextData}

    **REQUIRED OUTPUT TEMPLATE:**

    Job Title:        ${input.role}
    Job Location:     ${input.location || 'TBD'}
    Function:         ${input.industry}
    Employment Type:  ${input.employmentType || 'Permanent'}
    Line Manager:     [Insert appropriate manager title]
    Position ID:      [Generate ID, e.g. ${input.role.substring(0, 3).toUpperCase()}-001]

    POSITION SUMMARY:
    • [Describing the strategic purpose of the role]

    PRIMARY DUTIES AND RESPONSIBILITIES:
    • [8-10 comprehensive bullet points]

    KNOWLEDGE AND EXPERIENCE:
    • Education: [Required degrees]
    • Experience: [Required years]

    BEHAVIORAL SKILLS:
    • [Brief descriptions]

    At the end, provide a JSON block with parsed requirements in this format:
    \`\`\`json
    {
      "education": ["requirement 1"],
      "experience": ["requirement 1"],
      "skills": ["skill 1"],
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
    const prompt = buildPrompt(input);
    let lastError: Error | null = null;

    // Try Replicate (Llama) FIRST if token is available
    if (process.env.REPLICATE_API_TOKEN) {
        try {
            console.log('🦙 Trying Replicate (Llama 3) for JD generation...');
            const response = await generateWithLlama(prompt, 3000);
            console.log('✅ Successfully generated JD using Replicate (Llama)');
            return parseResponse(response);
        } catch (error: any) {
            console.warn('⚠️ Replicate failed:', error.message);
            lastError = error;
            // Fall through to other providers
        }
    }

    // Fallback to configured providers (Gemini/OpenAI)
    const providers = await getActiveAIProviders();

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

export async function structureJD(jdText: string): Promise<{
    title: string;
    industry: string;
    seniority: string;
    requirements: any;
}> {
    const prompt = `
        Analyze the following Job Description text and extract key structural information.
        Return ONLY valid JSON.
        
        TEXT:
        ${jdText.substring(0, 4000)}

        JSON structure:
        {
            "title": "Extracted Job Title",
            "industry": "One of: Information Technology, Healthcare, Finance and Banking, Retail, Manufacturing, Education, Marketing and Advertising, Real Estate, Hospitality, Management Consulting, Other",
            "seniority": "One of: Entry-level, Mid-level, Senior-level, Lead/Principal, Managerial, Executive (C-Suite/VP)",
            "requirements": {
                "education": ["req 1"],
                "experience": ["req 1"],
                "skills": ["skill 1"],
                "certifications": ["cert 1"]
            }
        }
    `;

    // Try Replicate first
    if (process.env.REPLICATE_API_TOKEN) {
        try {
            console.log('🦙 Structuring JD with Llama...');
            const response = await generateWithLlama(prompt, 2000);
            const jsonMatch = response.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }
        } catch (error: any) {
            console.warn('⚠️ Replicate structureJD failed:', error.message);
        }
    }

    // Fallback to configured providers
    const providers = await getActiveAIProviders();

    for (const provider of providers) {
        try {
            let response: string;
            if (provider.provider === 'gemini') {
                response = await generateWithGemini(provider.apiKey, provider.model, prompt);
            } else if (provider.provider === 'openai') {
                response = await generateWithOpenAI(provider.apiKey, provider.model, prompt);
            } else continue;

            const jsonMatch = response.match(/```json\n([\s\S]*?)\n```/) || [null, response];
            return JSON.parse(jsonMatch[1].trim());
        } catch (error) {
            console.error('JD Structuring error:', error);
        }
    }

    return {
        title: 'Parsed Position',
        industry: 'Other',
        seniority: 'Mid-level',
        requirements: { education: [], experience: [], skills: [], certifications: [] }
    };
}
