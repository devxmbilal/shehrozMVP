// LongCat AI Service
// Documentation: https://longcat.chat/platform/docs/APIDocs.html
// Endpoints:
//   - OpenAI format: POST /openai/v1/chat/completions  
//   - Anthropic format: POST /anthropic/v1/messages

const LONGCAT_API_KEY = process.env.LONGCAT_API_KEY || '';
const LONGCAT_BASE_URL = 'https://api.longcat.chat';

// Debug: Log API key status on module load
console.log(`🐱 LongCat Service: API Key ${LONGCAT_API_KEY ? `loaded (${LONGCAT_API_KEY.substring(0, 10)}...)` : 'NOT CONFIGURED'}`);

interface OpenAIResponse {
    choices?: Array<{ message?: { content?: string } }>;
}

interface AnthropicResponse {
    content?: Array<{ type: string; text?: string }>;
}

export async function generateWithLongCat(
    prompt: string,
    maxTokens: number = 4000,
    systemPrompt?: string
): Promise<string> {
    if (!LONGCAT_API_KEY) {
        throw new Error('LONGCAT_API_KEY is not configured');
    }

    console.log('🐱 Generating with LongCat-Flash-Chat...');

    // Using OpenAI-compatible endpoint (recommended)
    const endpoint = `${LONGCAT_BASE_URL}/openai/v1/chat/completions`;
    console.log(`🐱 Using endpoint: ${endpoint}`);

    const requestBody = {
        model: 'LongCat-Flash-Chat',
        messages: [
            {
                role: 'system',
                content: systemPrompt || 'You are an expert AI assistant. Respond in valid JSON when requested.'
            },
            { role: 'user', content: prompt }
        ],
        stream: false,
        max_tokens: maxTokens,
        temperature: 0.7,
    };

    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${LONGCAT_API_KEY}`,
            },
            body: JSON.stringify(requestBody),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`${response.status} ${errorText.substring(0, 300)}`);
        }

        const data: OpenAIResponse = await response.json();
        console.log('🐱 Response received');

        // OpenAI format response
        if (data.choices && data.choices[0]?.message?.content) {
            console.log('✅ LongCat generation successful');
            return data.choices[0].message.content;
        }

        throw new Error('No content in response');
    } catch (error: any) {
        console.error('❌ LongCat API error:', error.message);

        // Try Anthropic endpoint as fallback
        console.log('🐱 Trying Anthropic endpoint as fallback...');
        return await generateWithLongCatAnthropic(prompt, maxTokens, systemPrompt);
    }
}

async function generateWithLongCatAnthropic(
    prompt: string,
    maxTokens: number,
    systemPrompt?: string
): Promise<string> {
    const endpoint = `${LONGCAT_BASE_URL}/anthropic/v1/messages`;
    console.log(`🐱 Using Anthropic endpoint: ${endpoint}`);

    const requestBody = {
        model: 'LongCat-Flash-Chat',
        max_tokens: maxTokens,
        messages: [
            { role: 'user', content: prompt }
        ],
        system: systemPrompt || 'You are an expert AI assistant. Respond in valid JSON when requested.',
        stream: false,
        temperature: 0.7,
    };

    const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${LONGCAT_API_KEY}`,
        },
        body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Anthropic endpoint: ${response.status} ${errorText.substring(0, 300)}`);
    }

    const data: AnthropicResponse = await response.json();

    // Anthropic format response
    if (data.content && Array.isArray(data.content)) {
        const textContent = data.content.find((block) => block.type === 'text');
        if (textContent && textContent.text) {
            console.log('✅ LongCat (Anthropic) generation successful');
            return textContent.text;
        }
    }

    throw new Error('No content in Anthropic response');
}

export function isLongCatConfigured(): boolean {
    return Boolean(process.env.LONGCAT_API_KEY);
}
