import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from '@google/genai';
import type { Chat, Content } from '@google/genai';
import { ChatbotIcon } from './icons/ChatbotIcon';
import { SendIcon } from './icons/SendIcon';
import { XIcon } from './icons/XIcon';
import { PaperclipIcon } from './icons/PaperclipIcon';
import { SpinnerIcon } from './icons/SpinnerIcon';

type Message = {
    from: 'user' | 'bot' | 'error';
    text: string;
};

const CHATBOT_HISTORY_KEY = 'sahros_chatbot_history';

const loadChatHistory = (): Message[] => {
    try {
        const storedHistory = localStorage.getItem(CHATBOT_HISTORY_KEY);
        if (storedHistory) {
            const parsedHistory = JSON.parse(storedHistory);
            if (Array.isArray(parsedHistory) && parsedHistory.length > 0) {
                return parsedHistory;
            }
        }
    } catch (e) {
        console.error("Failed to load chat history:", e);
    }
    return [{ from: 'bot', text: 'Hello! I am SAHROS assistant. How can I help you today?' }];
};

export const Chatbot: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>(loadChatHistory);
    const [inputValue, setInputValue] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const chatRef = useRef<Chat | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (isOpen) {
            try {
                const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
                
                const history: Content[] = messages
                    .filter(msg => msg.from === 'user' || msg.from === 'bot')
                    .map(msg => ({
                        role: msg.from === 'user' ? 'user' : 'model',
                        parts: [{ text: msg.text }],
                    }));

                // Initializing chat with gemini-3-flash-preview for better support and performance
                chatRef.current = ai.chats.create({
                    model: 'gemini-3-flash-preview',
                    config: {
                        systemInstruction: "You are SAHROS, a friendly and helpful AI assistant for HR professionals using the SAHROS recruitment platform. Your goal is to answer questions about HR, recruitment, and how to use the SAHROS application. Keep your answers concise and helpful.",
                    },
                    history: history,
                });
            } catch (e) {
                console.error("Failed to initialize chat:", e);
                setMessages(prev => [...prev, { from: 'error', text: 'Failed to initialize the assistant. Please check your API key and refresh.'}]);
            }
        }
    }, [isOpen]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isLoading]);

    useEffect(() => {
        try {
            // Persist history whenever messages change.
            localStorage.setItem(CHATBOT_HISTORY_KEY, JSON.stringify(messages));
        } catch (e) {
            console.error("Failed to save chat history:", e);
        }
    }, [messages]);

    const handleSend = async () => {
        if (inputValue.trim() && !isLoading) {
            const userMessage: Message = { from: 'user', text: inputValue };
            setMessages(prev => [...prev, userMessage]);
            setInputValue('');
            setIsLoading(true);

            if (!chatRef.current) {
                setMessages(prev => [...prev, { from: 'error', text: 'Chat session not initialized. Please try closing and reopening the assistant.'}]);
                setIsLoading(false);
                return;
            }

            try {
                const response = await chatRef.current.sendMessage({ message: inputValue });
                const botMessage: Message = { from: 'bot', text: response.text };
                setMessages(prev => [...prev, botMessage]);
            } catch (error) {
                console.error("Chatbot API error:", error);
                const errorMessage: Message = { from: 'error', text: "Sorry, I'm having trouble connecting. Please try again later." };
                setMessages(prev => [...prev, errorMessage]);
            } finally {
                setIsLoading(false);
            }
        }
    };

    if (!isOpen) {
        return (
            <button
                onClick={() => setIsOpen(true)}
                className="fixed bottom-6 right-6 bg-blue-600 text-white p-4 rounded-full shadow-lg hover:bg-blue-700 transition-transform hover:scale-110"
                aria-label="Open chatbot"
            >
                <ChatbotIcon className="w-8 h-8" />
            </button>
        );
    }

    return (
        <div className="fixed bottom-6 right-6 w-96 h-[600px] bg-white dark:bg-slate-800 rounded-2xl shadow-2xl flex flex-col border border-slate-200 dark:border-slate-700 animate-fade-in-up">
            <header className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-3">
                    <ChatbotIcon className="w-8 h-8 text-blue-500" />
                    <div>
                        <h3 className="font-bold text-lg">SAHROS Assistant</h3>
                        <p className="text-sm text-green-500">Online</p>
                    </div>
                </div>
                <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200" aria-label="Close chatbot">
                    <XIcon className="w-6 h-6" />
                </button>
            </header>
            <main className="flex-1 p-4 overflow-y-auto space-y-4">
                {messages.map((msg, index) => (
                    <div key={index} className={`flex items-end gap-2 ${msg.from === 'user' ? 'justify-end' : ''}`}>
                        {msg.from !== 'user' && <div className="w-8 h-8 bg-slate-200 dark:bg-slate-700 rounded-full flex items-center justify-center flex-shrink-0"><ChatbotIcon className="w-5 h-5 text-slate-500" /></div>}
                        <div className={`max-w-xs p-3 rounded-2xl ${
                            msg.from === 'user' ? 'bg-blue-600 text-white rounded-br-none' : 
                            msg.from === 'bot' ? 'bg-slate-100 dark:bg-slate-700 rounded-bl-none' : 
                            'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-bl-none'
                        }`}>
                            <p className="text-sm">{msg.text}</p>
                        </div>
                    </div>
                ))}
                 {isLoading && (
                    <div className="flex items-end gap-2">
                        <div className="w-8 h-8 bg-slate-200 dark:bg-slate-700 rounded-full flex items-center justify-center flex-shrink-0"><ChatbotIcon className="w-5 h-5 text-slate-500" /></div>
                        <div className="max-w-xs p-3 rounded-2xl bg-slate-100 dark:bg-slate-700 rounded-bl-none">
                           <SpinnerIcon className="w-5 h-5 text-slate-500" />
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </main>
            <footer className="p-4 border-t border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2">
                    <button className="p-2 text-slate-500 hover:text-blue-500" aria-label="Attach file" disabled>
                        <PaperclipIcon className="w-6 h-6" />
                    </button>
                    <input
                        type="text"
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                        placeholder="Type a message..."
                        className="flex-1 bg-slate-100 dark:bg-slate-700 border-transparent focus:border-blue-500 focus:ring-blue-500 rounded-lg p-2 text-sm"
                        aria-label="Chat input"
                    />
                    <button onClick={handleSend} className="p-2 text-blue-600 hover:text-blue-800 disabled:text-slate-400" disabled={!inputValue.trim() || isLoading}>
                        <SendIcon className="w-6 h-6" />
                    </button>
                </div>
            </footer>
        </div>
    );
};