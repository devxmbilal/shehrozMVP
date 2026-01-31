'use client';

import { useState, useEffect } from 'react';
import { Bot, Save, Check, Loader2, Eye, EyeOff, ArrowUp, ArrowDown, Zap, RefreshCw } from 'lucide-react';

interface AIProvider {
    provider: 'gemini' | 'openai';
    name: string;
    apiKey: string;
    model: string;
    priority: number;
    isActive: boolean;
}

export default function AISettingsPage() {
    const [saved, setSaved] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showApiKeys, setShowApiKeys] = useState<Record<string, boolean>>({});
    const [providers, setProviders] = useState<AIProvider[]>([]);

    useEffect(() => {
        fetchConfig();
    }, []);

    const fetchConfig = async () => {
        try {
            const token = localStorage.getItem('superAdminToken');
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/super-admin/system-config`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            if (res.ok) {
                const data = await res.json();
                setProviders(data.config.aiProviders || []);
            }
        } catch (error) {
            console.error('Failed to fetch config:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const token = localStorage.getItem('superAdminToken');
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/super-admin/system-config`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ aiProviders: providers })
            });

            if (res.ok) {
                setSaved(true);
                setTimeout(() => setSaved(false), 3000);
            }
        } catch (error) {
            console.error('Failed to save config:', error);
        } finally {
            setSaving(false);
        }
    };

    const updateProvider = (provider: string, field: keyof AIProvider, value: any) => {
        setProviders(prev => prev.map(p =>
            p.provider === provider ? { ...p, [field]: value } : p
        ));
    };

    const movePriority = (provider: string, direction: 'up' | 'down') => {
        const sorted = [...providers].sort((a, b) => a.priority - b.priority);
        const index = sorted.findIndex(p => p.provider === provider);

        if (direction === 'up' && index > 0) {
            // Swap priorities with the one above
            const temp = sorted[index].priority;
            sorted[index].priority = sorted[index - 1].priority;
            sorted[index - 1].priority = temp;
        } else if (direction === 'down' && index < sorted.length - 1) {
            // Swap priorities with the one below
            const temp = sorted[index].priority;
            sorted[index].priority = sorted[index + 1].priority;
            sorted[index + 1].priority = temp;
        }

        setProviders(sorted);
    };

    const toggleShowApiKey = (provider: string) => {
        setShowApiKeys(prev => ({ ...prev, [provider]: !prev[provider] }));
    };

    const [fetchingModels, setFetchingModels] = useState<Record<string, boolean>>({});
    const [dynamicModels, setDynamicModels] = useState<Record<string, { value: string, label: string }[]>>({});

    const handleFetchModels = async (provider: string, apiKey: string) => {
        if (!apiKey) return;

        setFetchingModels(prev => ({ ...prev, [provider]: true }));
        try {
            const token = localStorage.getItem('superAdminToken');
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/super-admin/ai/models`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ provider, apiKey })
            });

            if (res.ok) {
                const data = await res.json();
                if (data.models && Array.isArray(data.models)) {
                    setDynamicModels(prev => ({
                        ...prev,
                        [provider]: data.models.map((m: any) => ({
                            value: m.id,
                            label: m.displayName || m.id
                        }))
                    }));
                }
            } else {
                console.error('Failed to fetch models');
            }
        } catch (error) {
            console.error('Error fetching models:', error);
        } finally {
            setFetchingModels(prev => ({ ...prev, [provider]: false }));
        }
    };

    const getModelOptions = (provider: string) => {
        // Return dynamic models if available
        if (dynamicModels[provider] && dynamicModels[provider].length > 0) {
            return dynamicModels[provider];
        }

        // Fallback defaults
        if (provider === 'gemini') {
            return [
                { value: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash (Free Tier)' },
                { value: 'gemini-1.5-flash', label: 'Gemini 1.5 Flash (Free Tier)' },
                { value: 'gemini-1.5-flash-8b', label: 'Gemini 1.5 Flash 8B (Free Tier)' },
                { value: 'gemini-1.5-pro', label: 'Gemini 1.5 Pro' },
                { value: 'gemini-pro', label: 'Gemini Pro (Legacy)' },
            ];
        } else if (provider === 'openai') {
            return [
                { value: 'gpt-4o', label: 'GPT-4o (Recommended)' },
                { value: 'gpt-4-turbo', label: 'GPT-4 Turbo' },
                { value: 'gpt-4', label: 'GPT-4' },
                { value: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo (Cheapest)' },
            ];
        }
        return [];
    };

    const getProviderIcon = (provider: string) => {
        if (provider === 'gemini') {
            return (
                <div className="w-12 h-12 rounded-xl bg-blue-600/10 flex items-center justify-center">
                    <span className="text-2xl">♊</span>
                </div>
            );
        } else if (provider === 'openai') {
            return (
                <div className="w-12 h-12 rounded-xl bg-green-600/10 flex items-center justify-center">
                    <Bot className="w-6 h-6 text-green-600" />
                </div>
            );
        }
        return null;
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96">
                <Loader2 className="w-8 h-8 animate-spin text-red-600" />
            </div>
        );
    }

    const sortedProviders = [...providers].sort((a, b) => a.priority - b.priority);

    return (
        <div className="animate-fadeIn max-w-4xl mx-auto">
            {/* Toast */}
            {saved && (
                <div className="fixed top-6 right-6 z-50 p-4 px-6 bg-green-600 text-white rounded-xl shadow-2xl flex items-center gap-3">
                    <Check className="w-5 h-5" />
                    <p className="font-bold text-sm">AI settings saved successfully!</p>
                </div>
            )}

            {/* Header */}
            <div className="mb-12">
                <h1 className="text-5xl font-black uppercase tracking-tighter" style={{ color: 'var(--text)' }}>
                    AI <span className="text-red-600">Settings</span>
                </h1>
                <p className="opacity-40 mt-2 font-black uppercase text-[10px] tracking-[0.3em]">Configure AI providers for candidate assessments</p>
            </div>

            {/* Info Banner */}
            <div className="mb-8 p-5 rounded-2xl bg-blue-600/10 border border-blue-600/20">
                <div className="flex items-start gap-4">
                    <Zap className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
                    <div>
                        <h3 className="font-black text-sm mb-1" style={{ color: 'var(--text)' }}>How it works</h3>
                        <p className="text-[11px] opacity-60 leading-relaxed">
                            The system will try to use AI providers based on their priority order. If the primary provider fails,
                            it will automatically fallback to the next available active provider. Make sure to add valid API keys
                            and mark providers as active.
                        </p>
                    </div>
                </div>
            </div>

            <div className="space-y-6">
                {sortedProviders.map((provider, index) => (
                    <div
                        key={provider.provider}
                        className="card shadow-2xl p-8 border-none bg-slate-500/[0.02]"
                    >
                        <div className="flex items-start justify-between mb-6">
                            <div className="flex items-center gap-4">
                                {getProviderIcon(provider.provider)}
                                <div>
                                    <div className="flex items-center gap-3">
                                        <h2 className="text-lg font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>
                                            {provider.name}
                                        </h2>
                                        <span className="text-[8px] font-black px-2 py-1 rounded-full bg-slate-500/10 uppercase">
                                            Priority {provider.priority}
                                        </span>
                                        {provider.isActive ? (
                                            <span className="text-[8px] font-black px-2 py-1 rounded-full bg-green-600/20 text-green-600 uppercase">
                                                Active
                                            </span>
                                        ) : (
                                            <span className="text-[8px] font-black px-2 py-1 rounded-full bg-red-600/20 text-red-600 uppercase">
                                                Inactive
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-[9px] font-black uppercase tracking-widest opacity-30 mt-1">
                                        {provider.provider === 'gemini' ? 'Google AI Studio' : 'OpenAI Platform'}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => movePriority(provider.provider, 'up')}
                                    disabled={index === 0}
                                    className="p-2 rounded-lg bg-slate-500/10 hover:bg-slate-500/20 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                    title="Move up in priority"
                                >
                                    <ArrowUp className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => movePriority(provider.provider, 'down')}
                                    disabled={index === sortedProviders.length - 1}
                                    className="p-2 rounded-lg bg-slate-500/10 hover:bg-slate-500/20 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                    title="Move down in priority"
                                >
                                    <ArrowDown className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        <div className="space-y-5">
                            {/* API Key */}
                            <div>
                                <label className="input-label text-[9px] tracking-[0.3em] opacity-40">API Key</label>
                                <div className="relative">
                                    <input
                                        type={showApiKeys[provider.provider] ? 'text' : 'password'}
                                        value={provider.apiKey}
                                        onChange={(e) => updateProvider(provider.provider, 'apiKey', e.target.value)}
                                        placeholder={provider.provider === 'gemini' ? 'Enter your Gemini API key...' : 'Enter your OpenAI API key...'}
                                        className="input pr-12"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => toggleShowApiKey(provider.provider)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 p-1 rounded opacity-40 hover:opacity-100 transition-opacity"
                                    >
                                        {showApiKeys[provider.provider] ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                    </button>
                                </div>
                                <div className="mt-2 flex items-center justify-between">
                                    <p className="text-[9px] opacity-30">
                                        {provider.provider === 'gemini'
                                            ? 'Get your API key from https://aistudio.google.com/apikey'
                                            : 'Get your API key from https://platform.openai.com/api-keys'}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => handleFetchModels(provider.provider, provider.apiKey)}
                                        disabled={fetchingModels[provider.provider] || !provider.apiKey}
                                        className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-wider text-blue-600 hover:text-blue-700 disabled:opacity-50"
                                    >
                                        <RefreshCw className={`w-3 h-3 ${fetchingModels[provider.provider] ? 'animate-spin' : ''}`} />
                                        Fetch Models
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-6">
                                {/* Model Selection */}
                                <div>
                                    <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Model</label>
                                    <select
                                        value={provider.model}
                                        onChange={(e) => updateProvider(provider.provider, 'model', e.target.value)}
                                        className="input"
                                    >
                                        {getModelOptions(provider.provider).map(model => (
                                            <option key={model.value} value={model.value}>{model.label}</option>
                                        ))}
                                    </select>
                                </div>

                                {/* Active Toggle */}
                                <div className="flex items-end">
                                    <label className="flex items-center gap-3 cursor-pointer p-3 rounded-xl bg-slate-500/5 hover:bg-slate-500/10 transition-colors w-full">
                                        <input
                                            type="checkbox"
                                            checked={provider.isActive}
                                            onChange={(e) => updateProvider(provider.provider, 'isActive', e.target.checked)}
                                            className="w-5 h-5 rounded accent-green-600"
                                        />
                                        <div>
                                            <span className="text-sm font-bold block">Enable Provider</span>
                                            <span className="text-[9px] opacity-40">Allow this provider to be used</span>
                                        </div>
                                    </label>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Save Button */}
            <div className="mt-10 flex justify-end">
                <button
                    onClick={handleSave}
                    disabled={saving}
                    className="p-4 px-10 rounded-xl bg-red-600 text-white font-black uppercase text-[10px] tracking-widest shadow-xl shadow-red-600/20 hover:scale-105 transition-transform flex items-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {saving ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Saving...
                        </>
                    ) : (
                        <>
                            <Save className="w-4 h-4" />
                            Save AI Settings
                        </>
                    )}
                </button>
            </div>
        </div>
    );
}
