import { GoogleGenerativeAI } from '@google/generative-ai';

export interface AIModel {
    id: string;
    displayName: string;
    description?: string;
}

export async function listGeminiModels(apiKey: string): Promise<AIModel[]> {
    try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' }); // Dummy init to get manager access if needed, though SDK usually exposes getModel directly on main class? 
        // Actually, the GoogleGenerativeAI class doesn't directly expose listModels in the lightweight node SDK typically used for generation.
        // Wait, the Google AI Studio/Vertex AI SDKs might be different.
        // Let's check available methods or use a direct REST call if SDK doesn't support it easily.
        // The @google/generative-ai package usually allows listing models.
        // It's `genAI.getGenerativeModel`... wait.

        // Correct approach for valid SDK usage:
        // Actually, the REST API is `foundationalModels.list`.
        // Let's check if the generic SDK has it. A simpler way might be to just try a few known models or use fetch.
        // Documentation says: GET https://generativelanguage.googleapis.com/v1beta/models?key=YOUR_KEY

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
        if (!response.ok) {
            throw new Error(`Failed to fetch models: ${response.statusText}`);
        }

        const data: { models?: any[] } = await response.json();
        // Filter for 'generateContent' supported models
        if (!data.models) return [];

        return data.models
            .filter((m: any) => m.supportedGenerationMethods?.includes('generateContent'))
            .map((m: any) => ({
                id: m.name.replace('models/', ''),
                displayName: m.displayName,
                description: m.description
            }));

    } catch (error) {
        console.error('List Gemini Models Error:', error);
        // Fallback to static list if API fails
        return [
            { id: 'gemini-2.0-flash', displayName: 'Gemini 2.0 Flash (Default)' },
            { id: 'gemini-1.5-flash', displayName: 'Gemini 1.5 Flash' },
            { id: 'gemini-1.5-pro', displayName: 'Gemini 1.5 Pro' },
            { id: 'gemini-1.0-pro', displayName: 'Gemini 1.0 Pro' },
        ];
    }
}
