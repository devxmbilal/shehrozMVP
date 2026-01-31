import SystemConfig from '../models/SystemConfig';

export interface AIProvider {
    provider: 'gemini' | 'openai';
    name: string;
    apiKey: string;
    model: string;
    priority: number;
    isActive: boolean;
}

export async function getActiveAIProviders(): Promise<AIProvider[]> {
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
