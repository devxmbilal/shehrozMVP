'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { candidatesApi } from '@/lib/api';
import { Candidate } from '@/types';
import {
    ChevronLeft,
    FileText,
    AlertTriangle,
    CheckCircle,
    Clock,
    ShieldAlert,
    BrainCircuit,
    MessageSquareQuote
} from 'lucide-react';

export default function CandidateDetailPage() {
    const params = useParams();
    const router = useRouter();
    const [candidate, setCandidate] = useState<any | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchCandidate = async () => {
            try {
                const res = await candidatesApi.get(params.id as string);
                setCandidate(res.data.candidate);
            } catch (error) {
                console.error('Failed to fetch candidate:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchCandidate();
    }, [params.id]);

    if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div></div>;
    if (!candidate) return <div className="text-center py-12 text-slate-400">Candidate not found</div>;

    const assessment = candidate.assessmentResults;

    return (
        <div className="animate-fadeIn max-w-7xl mx-auto pb-20">
            {/* Header */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-10 mb-12">
                <div className="flex-1 w-full text-center md:text-left">
                    <button onClick={() => router.back()} className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40 hover:opacity-100 mb-6 flex items-center justify-center md:justify-start gap-2 transition-opacity mx-auto md:mx-0">
                        <ChevronLeft className="w-3 h-3" /> Return to talent pool
                    </button>
                    <h1 className="text-5xl font-black uppercase tracking-tighter" style={{ color: 'var(--text)' }}>{candidate.name}</h1>
                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mt-4">
                        <p className="opacity-40 text-xs font-bold uppercase tracking-widest">{candidate.email}</p>
                        <div className="w-1 h-1 bg-slate-500/20 rounded-full"></div>
                        <p className="opacity-40 text-xs font-bold uppercase tracking-widest">{candidate.phone || 'No direct terminal'}</p>
                    </div>
                </div>
                <div className="flex flex-col items-center md:items-end gap-3 w-full md:w-auto">
                    <span className={`text-[10px] font-black px-6 py-2.5 rounded-xl uppercase tracking-[0.2em] shadow-2xl transition-all ${candidate.stage === 'SELECTED' ? 'bg-green-600 text-white shadow-green-600/20' :
                        candidate.stage === 'REJECTED' ? 'bg-red-600 text-white shadow-red-600/20' : 'bg-blue-600 text-white shadow-blue-600/20'
                        }`}>
                        {candidate.stage.replace('_', ' ')}
                    </span>
                    <p className="text-[9px] font-black opacity-30 uppercase tracking-widest italic">Ingested on {new Date(candidate.createdAt).toLocaleDateString()}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-10">
                {/* Left Column: AI & Assessment */}
                <div className="lg:col-span-1 space-y-10">
                    {/* Score Card */}
                    <div className="card shadow-2xl overflow-hidden border-none p-8 bg-blue-600/[0.03] relative group">
                        <div className="absolute top-0 left-0 w-1 h-full bg-blue-600"></div>
                        <h3 className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em] mb-8 flex items-center gap-2">
                            <BrainCircuit className="w-4 h-4" /> AI SYNTHESIS SCORE
                        </h3>
                        <div className="flex flex-col items-center gap-8">
                            <div className="relative w-32 h-32 transform group-hover:scale-110 transition-transform">
                                <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                                    <circle className="opacity-10" stroke="currentColor" strokeWidth="2.5" fill="none" cx="18" cy="18" r="16" />
                                    <circle className={`${candidate.compatibilityScore >= 70 ? 'text-green-500' : 'text-blue-600'}`} strokeWidth="2.5" strokeDasharray={`${candidate.compatibilityScore}, 100`} strokeLinecap="round" stroke="currentColor" fill="none" cx="18" cy="18" r="16" />
                                </svg>
                                <div className="absolute inset-0 flex items-center justify-center font-black text-3xl tracking-tighter" style={{ color: 'var(--text)' }}>
                                    {candidate.compatibilityScore}%
                                </div>
                            </div>
                            <p className="text-[10px] font-bold text-center opacity-40 uppercase tracking-widest leading-relaxed italic">
                                {candidate.compatibilityScore >= 70 ? 'Optimal role alignment detected' : 'Partial alignment requiring manual vetting override'}
                            </p>
                        </div>
                    </div>

                    {/* Technical Assessment Card */}
                    <div className="card shadow-2xl p-8 relative overflow-hidden bg-slate-500/[0.02] border-none">
                        <div className="absolute top-0 right-0 p-4 opacity-5">
                            <CheckCircle className="w-12 h-12" />
                        </div>
                        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] mb-8 opacity-30 flex items-center gap-2">
                            VETTING PROTOCOL
                        </h3>
                        {candidate.assessmentScore !== undefined ? (
                            <div className="space-y-8">
                                <div className="flex justify-between items-end">
                                    <span className="text-5xl font-black tracking-tighter" style={{ color: 'var(--text)' }}>{candidate.assessmentScore}%</span>
                                    <span className={`text-[9px] font-black px-2 py-1 rounded uppercase tracking-widest ${candidate.assessmentScore >= 70 ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>
                                        {candidate.assessmentScore >= 70 ? 'PASS' : 'FAIL'}
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-6 pt-6 border-t border-slate-500/5">
                                    <div className="space-y-1">
                                        <p className="text-[8px] font-black opacity-20 uppercase tracking-widest">DURATION</p>
                                        <p className="text-xs font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>{Math.floor(assessment?.timeTaken / 60)}m {assessment?.timeTaken % 60}s</p>
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-[8px] font-black opacity-20 uppercase tracking-widest">INTEGRITY</p>
                                        <p className={`text-xs font-black uppercase tracking-tight ${assessment?.tabSwitches > 0 ? 'text-red-500' : 'text-green-500'}`}>
                                            {assessment?.tabSwitches > 0 ? `${assessment.tabSwitches} SENSE` : 'CLEAN'}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-10 border-2 border-dashed border-slate-500/10 rounded-2xl">
                                <p className="text-[10px] font-black opacity-30 uppercase tracking-widest italic">PROTOCOL AWAITING INITIALIZATION</p>
                            </div>
                        )}
                    </div>

                    {/* Red Flags Card */}
                    {candidate.redFlags && candidate.redFlags.length > 0 && (
                        <div className="card border-none bg-red-600/[0.03] p-8 shadow-2xl relative">
                            <div className="absolute top-0 left-0 w-1 h-full bg-red-600"></div>
                            <h3 className="text-[10px] font-black text-red-600 uppercase tracking-[0.2em] mb-6 flex items-center gap-3">
                                <AlertTriangle className="w-4 h-4" /> ANOMALY DETECTION
                            </h3>
                            <ul className="space-y-4">
                                {candidate.redFlags.map((flag: string, idx: number) => (
                                    <li key={idx} className="flex gap-3 text-[10px] font-bold text-red-600 uppercase tracking-tight leading-relaxed italic opacity-70">
                                        <span className="shrink-0">●</span> {flag}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>

                {/* Right Column: Summaries & Questions */}
                <div className="lg:col-span-3 space-y-10">
                    {/* Executive Summary */}
                    <div className="card shadow-2xl p-10 relative overflow-hidden bg-slate-500/[0.02] border-none">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/5 rounded-bl-full -mr-10 -mt-10"></div>
                        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] mb-8 opacity-30 flex items-center gap-4">
                            EXECUTIVE SYNTHESIS
                            <div className="h-px flex-1 bg-slate-500/5"></div>
                        </h3>
                        <p className="text-lg font-bold italic leading-relaxed opacity-80" style={{ color: 'var(--text)' }}>
                            "{candidate.executiveSummary || 'No data generated for this entity.'}"
                        </p>
                    </div>

                    {/* AI Analysis Breakdowns */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                        <div className="card shadow-2xl p-8 bg-slate-500/[0.02] border-none">
                            <h4 className="text-[9px] font-black opacity-30 uppercase tracking-widest mb-6 border-b border-slate-500/5 pb-4">Alignment Analysis</h4>
                            <p className="text-sm font-bold uppercase tracking-tight leading-relaxed" style={{ color: 'var(--text)' }}>{candidate.aiAnalysis?.experienceMatch || 'N/A'}</p>
                        </div>
                        <div className="card shadow-2xl p-8 bg-slate-500/[0.02] border-none">
                            <h4 className="text-[9px] font-black opacity-30 uppercase tracking-widest mb-6 border-b border-slate-500/5 pb-4">Skill Divergence</h4>
                            <p className="text-sm font-bold uppercase tracking-tight leading-relaxed" style={{ color: 'var(--text)' }}>{candidate.aiAnalysis?.skillsGap || 'Zero divergence detected.'}</p>
                        </div>
                    </div>

                    {/* Suggested Questions */}
                    {candidate.suggestedQuestions && (
                        <div className="card shadow-2xl p-10 bg-indigo-600/[0.03] border-none relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-8 opacity-5">
                                <BrainCircuit className="w-16 h-16" />
                            </div>
                            <h3 className="text-[10px] font-black text-indigo-600 uppercase mb-10 tracking-[0.3em] flex items-center gap-4">
                                INTELLIGENT INTERROGATION STRATEGY
                                <div className="h-px flex-1 bg-indigo-600/10"></div>
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                                {candidate.suggestedQuestions.technical && (
                                    <div className="space-y-4">
                                        <p className="text-[8px] font-black text-indigo-600 uppercase tracking-[0.4em]">TECHNICAL VETTING</p>
                                        <div className="p-6 rounded-2xl bg-slate-500/[0.03] border border-indigo-600/10 text-xs font-black uppercase tracking-tight leading-relaxed italic opacity-80" style={{ color: 'var(--text)' }}>
                                            {candidate.suggestedQuestions.technical}
                                        </div>
                                    </div>
                                )}
                                {candidate.suggestedQuestions.behavioral && (
                                    <div className="space-y-4">
                                        <p className="text-[8px] font-black text-blue-600 uppercase tracking-[0.4em]">CULTURAL DYNAMICS</p>
                                        <div className="p-6 rounded-2xl bg-slate-500/[0.03] border border-blue-600/10 text-xs font-black uppercase tracking-tight leading-relaxed italic opacity-80" style={{ color: 'var(--text)' }}>
                                            {candidate.suggestedQuestions.behavioral}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* CV Text View */}
                    <div className="card shadow-2xl p-10 bg-slate-500/[0.02] border-none">
                        <div className="flex items-center justify-between mb-10">
                            <h3 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-30">DOCUMENT EXTRACTION</h3>
                            <button className="text-blue-600 text-[10px] font-black uppercase tracking-widest hover:underline px-4">ORIGINAL FORMAT</button>
                        </div>
                        <div className="bg-slate-500/[0.05] p-10 rounded-3xl max-h-[500px] overflow-y-auto no-scrollbar shadow-inner">
                            <pre className="text-[10px] font-black uppercase leading-[1.6] opacity-30 font-mono tracking-tighter whitespace-pre-wrap">
                                {candidate.cvText}
                            </pre>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
