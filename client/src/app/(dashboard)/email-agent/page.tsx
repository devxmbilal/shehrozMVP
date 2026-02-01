'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Mail, Play, Square, Settings, RefreshCw, CheckCircle, XCircle, Clock, AlertCircle, Eye, Target, Filter } from 'lucide-react';
import api from '@/lib/api';

interface EmailConfig {
    email: string;
    hasPassword: boolean;
    pollingInterval: number;
    autoAddThreshold: number;
    targetJobIds?: string[];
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

interface Job {
    _id: string;
    title: string;
}

export default function EmailAgentPage() {
    const [status, setStatus] = useState<AgentStatus | null>(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [jobUpdateLoading, setJobUpdateLoading] = useState(false);
    const [activeJobs, setActiveJobs] = useState<Job[]>([]);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        fetchStatus();
        fetchActiveJobs();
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

    const fetchActiveJobs = async () => {
        try {
            const res = await api.get('/jobs?status=ACTIVE');
            if (res.data.jobs) {
                setActiveJobs(res.data.jobs);
            }
        } catch (error) {
            console.error('Failed to fetch jobs', error);
        }
    };

    const handleTargetJobChange = async (jobIds: string[]) => {
        setJobUpdateLoading(true);
        setError('');
        setSuccess('');

        try {
            await api.put('/email-agent/config', {
                targetJobIds: jobIds
            });

            if (status && status.config) {
                setStatus({
                    ...status,
                    config: { ...status.config, targetJobIds: jobIds }
                });
            }
            setSuccess(jobIds.length > 0 ? `Updated: ${jobIds.length} job targets` : 'Auto-Detect Mode Active');
            setTimeout(() => setSuccess(''), 3000);
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to update configuration');
        } finally {
            setJobUpdateLoading(false);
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

            {/* Multi-Job Target Selector */}
            {status?.config?.email && (
                <div className="card p-6 mb-8 border-2 border-dashed" style={{ backgroundColor: 'var(--surface-light)', borderColor: 'var(--surface-border)' }}>
                    <div className="flex flex-col md:flex-row items-start justify-between gap-8">
                        <div className="flex items-center gap-4">
                            <div
                                className="w-12 h-12 rounded-2xl flex items-center justify-center transition-all"
                                style={{
                                    backgroundColor: status.config.targetJobIds && status.config.targetJobIds.length > 0
                                        ? 'var(--primary)'
                                        : 'var(--surface)',
                                    color: status.config.targetJobIds && status.config.targetJobIds.length > 0
                                        ? 'white'
                                        : 'var(--text-secondary)',
                                    boxShadow: status.config.targetJobIds && status.config.targetJobIds.length > 0
                                        ? '0 20px 25px -5px rgba(59, 130, 246, 0.2)'
                                        : 'none'
                                }}
                            >
                                <Target className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="text-sm font-black uppercase tracking-tight">Job Target Control</h3>
                                <p className="text-[10px] font-bold opacity-50 max-w-xs mt-1 leading-relaxed">
                                    {status.config.targetJobIds && status.config.targetJobIds.length > 0
                                        ? `Processing CVs for ${status.config.targetJobIds.length} specific job(s) only.`
                                        : "Auto-Detect Mode: Processing CVs for ALL active jobs."}
                                </p>
                            </div>
                        </div>

                        <div className="w-full md:w-1/2">
                            {/* Selected Job Badges */}
                            <div className="flex flex-wrap gap-2 mb-4">
                                {status.config.targetJobIds && status.config.targetJobIds.length > 0 ? (
                                    status.config.targetJobIds.map(id => {
                                        const job = activeJobs.find(j => j._id === id);
                                        return (
                                            <div key={id} className="bg-indigo-600 text-white pl-3 pr-2 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest flex items-center gap-2 shadow-lg animate-fadeIn">
                                                <span>🎯 {job?.title || 'Job'}</span>
                                                <button
                                                    onClick={() => {
                                                        const current = status.config?.targetJobIds || [];
                                                        handleTargetJobChange(current.filter(x => x !== id));
                                                    }}
                                                    className="hover:bg-indigo-700/50 rounded-md p-1 transition-colors"
                                                >
                                                    <XCircle className="w-3 h-3" />
                                                </button>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div className="bg-slate-800 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 shadow-lg">
                                        <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                                        🤖 AI Auto-Detect (All Jobs)
                                    </div>
                                )}
                            </div>

                            {/* Job Selection Dropdown */}
                            <div className="relative group">
                                <Filter className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 opacity-30 group-focus-within:opacity-100 transition-opacity" />
                                <select
                                    className="w-full h-12 pl-12 pr-4 rounded-xl border-2 font-bold text-xs ring-0 outline-none focus:border-indigo-500 transition-all appearance-none cursor-pointer"
                                    style={{ backgroundColor: 'var(--surface)', color: 'var(--text)', borderColor: 'var(--surface-border)' }}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        if (val === 'CLEAR') {
                                            handleTargetJobChange([]);
                                        } else if (val) {
                                            const current = status.config?.targetJobIds || [];
                                            if (!current.includes(val)) {
                                                handleTargetJobChange([...current, val]);
                                            }
                                        }
                                        e.target.value = '';
                                    }}
                                    disabled={jobUpdateLoading}
                                >
                                    <option value="" disabled selected>Add Job Target...</option>
                                    <option value="CLEAR">✨ Clear All (Auto-Detect Mode)</option>
                                    <optgroup label="Active Jobs">
                                        {activeJobs
                                            .filter(j => !status.config?.targetJobIds?.includes(j._id))
                                            .map(job => (
                                                <option key={job._id} value={job._id}>{job.title}</option>
                                            ))
                                        }
                                    </optgroup>
                                </select>
                                {jobUpdateLoading && (
                                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                                        <RefreshCw className="w-3 h-3 animate-spin text-indigo-600" />
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Processing Logs */}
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
