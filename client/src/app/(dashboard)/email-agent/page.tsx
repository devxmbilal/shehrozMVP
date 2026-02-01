'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Mail, Play, Square, Settings, RefreshCw, CheckCircle, XCircle, Clock, AlertCircle, Eye } from 'lucide-react';
import api from '@/lib/api';

interface EmailConfig {
    email: string;
    hasPassword: boolean;
    pollingInterval: number;
    autoAddThreshold: number;
    lastProcessedAt?: string;
    totalProcessed: number;
    totalCandidatesAdded: number;
}

interface ProcessedLog {
    id: string;
    from: string;
    subject: string;
    status: string;
    matchedJob?: string;
    score?: number;
    createdAt: string;
}

interface AgentStatus {
    isConfigured: boolean;
    isRunning: boolean;
    config: EmailConfig | null;
    recentEmails: ProcessedLog[];
}

export default function EmailAgentPage() {
    const [status, setStatus] = useState<AgentStatus | null>(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        fetchStatus();
    }, []);

    const fetchStatus = async () => {
        try {
            const res = await api.get('/email-agent/status');
            setStatus(res.data);
        } catch (err) {
            console.error('Failed to fetch status:', err);
        } finally {
            setLoading(false);
        }
    };



    const toggleAgent = async () => {
        setError('');
        setActionLoading(true);

        try {
            if (status?.isRunning) {
                await api.post('/email-agent/stop');
            } else {
                await api.post('/email-agent/start');
            }
            await fetchStatus();
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to toggle agent');
        } finally {
            setActionLoading(false);
        }
    };

    const getStatusIcon = (emailStatus: string) => {
        switch (emailStatus) {
            case 'COMPLETED':
                return <CheckCircle className="w-4 h-4 text-green-500" />;
            case 'FAILED':
                return <XCircle className="w-4 h-4 text-red-500" />;
            case 'PROCESSING':
                return <RefreshCw className="w-4 h-4 text-blue-500 animate-spin" />;
            case 'SKIPPED':
                return <AlertCircle className="w-4 h-4 text-yellow-500" />;
            default:
                return <Clock className="w-4 h-4 text-slate-400" />;
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
        );
    }

    return (
        <div className="animate-fadeIn max-w-6xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-10">
                <div>
                    <h1 className="text-4xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>
                        Email Agent
                    </h1>
                    <p className="opacity-40 mt-2 text-sm font-medium">
                        AI-powered CV processing from your Gmail inbox
                    </p>
                </div>
                <div className="flex items-center gap-4">
                    <Link
                        href="/settings"
                        className="p-3 px-6 rounded-xl bg-slate-500/5 hover:bg-slate-500/10 transition-all flex items-center gap-2 text-[10px] font-black uppercase tracking-widest"
                    >
                        <Settings className="w-4 h-4" />
                        Configure
                    </Link>
                    <button
                        onClick={toggleAgent}
                        disabled={actionLoading || !status?.config?.email}
                        className={`p-3 px-6 rounded-xl text-white transition-all flex items-center gap-2 text-[10px] font-black uppercase tracking-widest shadow-lg ${status?.isRunning
                            ? 'bg-red-500 hover:bg-red-600 shadow-red-500/20'
                            : 'bg-green-500 hover:bg-green-600 shadow-green-500/20'
                            } disabled:opacity-50`}
                    >
                        {actionLoading ? (
                            <RefreshCw className="w-4 h-4 animate-spin" />
                        ) : status?.isRunning ? (
                            <Square className="w-4 h-4" />
                        ) : (
                            <Play className="w-4 h-4" />
                        )}
                        {status?.isRunning ? 'Stop Agent' : 'Start Agent'}
                    </button>
                </div>
            </div>

            {/* Alerts */}
            {error && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-500 px-6 py-4 rounded-xl mb-6 text-xs font-bold uppercase tracking-widest">
                    {error}
                </div>
            )}
            {success && (
                <div className="bg-green-500/10 border border-green-500/20 text-green-500 px-6 py-4 rounded-xl mb-6 text-xs font-bold uppercase tracking-widest">
                    {success}
                </div>
            )}



            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
                <div className="card p-6 bg-blue-600/5 border-none">
                    <div className="flex items-center gap-3 mb-2">
                        <Mail className="w-5 h-5 text-blue-600" />
                        <span className="text-[10px] font-black uppercase tracking-widest opacity-40">Status</span>
                    </div>
                    <p className={`text-2xl font-black ${status?.isRunning ? 'text-green-500' : 'text-slate-400'}`}>
                        {status?.isRunning ? 'RUNNING' : 'STOPPED'}
                    </p>
                </div>
                <div className="card p-6 bg-indigo-600/5 border-none">
                    <div className="flex items-center gap-3 mb-2">
                        <RefreshCw className="w-5 h-5 text-indigo-600" />
                        <span className="text-[10px] font-black uppercase tracking-widest opacity-40">Processed</span>
                    </div>
                    <p className="text-2xl font-black" style={{ color: 'var(--text)' }}>
                        {status?.config?.totalProcessed || 0}
                    </p>
                </div>
                <div className="card p-6 bg-green-600/5 border-none">
                    <div className="flex items-center gap-3 mb-2">
                        <CheckCircle className="w-5 h-5 text-green-600" />
                        <span className="text-[10px] font-black uppercase tracking-widest opacity-40">Candidates Added</span>
                    </div>
                    <p className="text-2xl font-black text-green-500">
                        {status?.config?.totalCandidatesAdded || 0}
                    </p>
                </div>
                <div className="card p-6 bg-purple-600/5 border-none">
                    <div className="flex items-center gap-3 mb-2">
                        <Clock className="w-5 h-5 text-purple-600" />
                        <span className="text-[10px] font-black uppercase tracking-widest opacity-40">Last Checked</span>
                    </div>
                    <p className="text-sm font-bold" style={{ color: 'var(--text)' }}>
                        {status?.config?.lastProcessedAt
                            ? new Date(status.config.lastProcessedAt).toLocaleString()
                            : 'Never'}
                    </p>
                </div>
            </div>

            {/* How it Works */}
            {!status?.config?.email && (
                <div className="card p-8 mb-8 bg-blue-600/5 border-none">
                    <h2 className="text-lg font-black uppercase tracking-tight mb-4" style={{ color: 'var(--text)' }}>
                        🤖 How Email Agent Works
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 text-center">
                        <div className="p-4">
                            <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-600 text-xl">📧</div>
                            <p className="text-xs font-bold opacity-60">Monitors your Gmail inbox for new applications</p>
                        </div>
                        <div className="p-4">
                            <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-indigo-600/10 flex items-center justify-center text-indigo-600 text-xl">📄</div>
                            <p className="text-xs font-bold opacity-60">Extracts CV attachments (PDF, DOC, DOCX)</p>
                        </div>
                        <div className="p-4">
                            <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-purple-600/10 flex items-center justify-center text-purple-600 text-xl">🤖</div>
                            <p className="text-xs font-bold opacity-60">AI analyzes CV and matches to active jobs</p>
                        </div>
                        <div className="p-4">
                            <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-green-600/10 flex items-center justify-center text-green-600 text-xl">✅</div>
                            <p className="text-xs font-bold opacity-60">Auto-adds qualified candidates to your pipeline</p>
                        </div>
                    </div>
                    <div className="mt-6 text-center">
                        <Link
                            href="/settings"
                            className="btn btn-primary inline-flex items-center gap-2"
                        >
                            Configure Gmail to Get Started
                        </Link>
                    </div>
                </div>
            )}

            {/* Recent Emails */}
            <div className="card shadow-2xl overflow-hidden border-none">
                <div className="p-6 border-b" style={{ borderColor: 'var(--surface-border)' }}>
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>
                            Processing Log
                        </h2>
                        <button
                            onClick={fetchStatus}
                            className="p-2 rounded-lg hover:bg-slate-500/10 transition-all"
                        >
                            <RefreshCw className="w-4 h-4" />
                        </button>
                    </div>
                </div>
                <div className="divide-y" style={{ borderColor: 'var(--surface-border)' }}>
                    {status?.recentEmails && status.recentEmails.length > 0 ? (
                        status.recentEmails.map((log) => (
                            <div key={log.id} className="p-4 hover:bg-slate-500/5 transition-all">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        {getStatusIcon(log.status)}
                                        <div>
                                            <p className="font-bold text-sm" style={{ color: 'var(--text)' }}>
                                                {log.subject || 'No Subject'}
                                            </p>
                                            <p className="text-xs opacity-40">{log.from}</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        {log.matchedJob && (
                                            <p className="text-xs font-bold text-blue-600">{log.matchedJob}</p>
                                        )}
                                        {log.score !== undefined && (
                                            <p className={`text-xs font-black ${log.score >= 70 ? 'text-green-500' : 'text-yellow-500'}`}>
                                                {log.score}% match
                                            </p>
                                        )}
                                        <p className="text-[10px] opacity-30 mt-1">
                                            {new Date(log.createdAt).toLocaleString()}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="p-12 text-center">
                            <Mail className="w-12 h-12 mx-auto mb-4 opacity-20" />
                            <p className="text-sm font-bold opacity-40">No emails processed yet</p>
                            <p className="text-xs opacity-30 mt-1">Start the agent to begin processing</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
