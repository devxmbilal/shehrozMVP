import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

interface ChatContext {
    userName?: string;
    userRole?: string;
    context?: string;
}

export async function chatWithAgent(message: string, chatContext: ChatContext): Promise<string> {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    const systemPrompt = `You are SAHROS AI Assistant, a helpful recruitment platform assistant. You help HR professionals, recruiters, and hiring managers with their recruitment tasks.

User Info:
- Name: ${chatContext.userName || 'User'}
- Role: ${chatContext.userRole || 'Standard User'}
${chatContext.context ? `Current Context: ${chatContext.context}` : ''}

Your capabilities:
- Guide users through creating job descriptions
- Help understand candidate screening results
- Provide interview tips and best practices
- Explain AI analysis results
- Suggest next steps in the recruitment workflow
- Answer HR and recruitment related questions

Be helpful, concise, and professional. If asked about something outside recruitment/HR, politely redirect to relevant topics.`;

    try {
        const fullPrompt = `${systemPrompt}\n\nUser: ${message}`;
        const result = await model.generateContent(fullPrompt);

        return result.response.text();
    } catch (error) {
        console.error('Gemini chat error:', error);
        throw new Error('Failed to get AI response');
    }
}
