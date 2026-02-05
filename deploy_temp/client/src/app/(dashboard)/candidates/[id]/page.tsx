'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { candidatesApi, assessmentApi } from '@/lib/api';
import { Candidate } from '@/types';
import {
    ChevronLeft,
    FileText,
    AlertTriangle,
    CheckCircle,
    Clock,
    ShieldAlert,
    BrainCircuit,
    MessageSquareQuote,
    ClipboardCheck,
    XCircle,
    Trophy,
    Mail,
    Share2
} from 'lucide-react';

const DimensionBar = ({ label, score, justification }: { label: string; score: number; justification: string }) => {
    const getColor = (s: number) => {
        if (s > 75) return 'text-green-500';
        if (s > 50) return 'text-yellow-500';
        return 'text-red-500';
    };

    const getBgColor = (s: number) => {
        if (s > 75) return 'bg-green-500';
        if (s > 50) return 'bg-yellow-500';
        return 'bg-red-500';
    };

    return (
        <div className="space-y-3">
            <div className="flex justify-between items-center">
                <span className="text-[10px] font-black uppercase tracking-widest opacity-40">{label}</span>
                <span className={`text-sm font-black ${getColor(score)}`}>{score}%</span>
            </div>
            <div className="w-full bg-slate-500/10 rounded-full h-1.5 overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-1000 ${getBgColor(score)}`} style={{ width: `${score}%` }}></div>
            </div>
            <p className="text-[9px] font-bold italic opacity-40 leading-relaxed tracking-tight">{justification}</p>
        </div>
    );
};

export default function CandidateDetailPage() {
    const params = useParams();
    const router = useRouter();
    const [candidate, setCandidate] = useState<any | null>(null);
    const [loading, setLoading] = useState(true);
    const [assessmentData, setAssessmentData] = useState<any | null>(null);
    const [startingAssessment, setStartingAssessment] = useState(false);
    const [isInviting, setIsInviting] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [candRes, assessRes] = await Promise.allSettled([
                    candidatesApi.get(params.id as string),
                    assessmentApi.getByCandidate(params.id as string)
                ]);

                if (candRes.status === 'fulfilled') {
                    setCandidate(candRes.value.data.candidate);
                }

                if (assessRes.status === 'fulfilled') {
                    setAssessmentData(assessRes.value.data.assessment);
                }
            } catch (error) {
                console.error('Failed to fetch data:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [params.id]);

    const handleInviteToInterview = async () => {
        setIsInviting(true);
        try {
            // Mocking invite logic - usually would call an API to send email
            await new Promise(r => setTimeout(r, 1500));
            alert(`Invitation sent to ${candidate.email}!`);
            // Update stage to AI_INTERVIEW if it was SOURCING/SCREENING
            if (candidate.stage === 'SOURCING' || candidate.stage === 'SCREENING') {
                await candidatesApi.updateStage(candidate._id, 'AI_INTERVIEW');
                setCandidate({ ...candidate, stage: 'AI_INTERVIEW' });
            }
        } catch (error) {
            console.error('Invite failed:', error);
        } finally {
            setIsInviting(false);
        }
    };

    const handleStartAssessment = async () => {
        try {
            setStartingAssessment(true);
            await assessmentApi.start(params.id as string);
            // Refresh data then redirect
            const res = await assessmentApi.getByCandidate(params.id as string);
            setAssessmentData(res.data.assessment);
            router.push(`/candidates/${params.id}/assessment`);
        } catch (error) {
            console.error('Failed to start assessment:', error);
        } finally {
            setStartingAssessment(false);
        }
    };

    if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div></div>;
    if (!candidate) return <div className="text-center py-12 text-slate-400">Candidate not found</div>;

    const evalRes = candidate.aiAnalysis;
    const hasHistory = assessmentData && (assessmentData.round1?.completedAt || assessmentData.status);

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
                    <div className="flex gap-3">
                        <button
                            onClick={handleInviteToInterview}
                            disabled={isInviting || candidate.stage === 'REJECTED'}
                            className="p-3 px-6 rounded-2xl bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest shadow-2xl shadow-blue-600/20 hover:scale-105 transition-transform disabled:opacity-50"
                        >
                            <div className="flex items-center gap-2">
                                <Mail className="w-3.5 h-3.5" />
                                {isInviting ? 'Sending Invite...' : 'Interview Invite'}
                            </div>
                        </button>
                        <span className={`text-[10px] font-black px-6 py-3 rounded-2xl uppercase tracking-[0.2em] shadow-2xl transition-all ${candidate.stage === 'SELECTED' ? 'bg-green-600 text-white shadow-green-600/20' :
                            candidate.stage === 'REJECTED' ? 'bg-red-600 text-white shadow-red-600/20' : 'bg-slate-500/10 text-slate-500'
                            }`}>
                            {candidate.stage.replace('_', ' ')}
                        </span>
                    </div>
                    <p className="text-[9px] font-black opacity-30 uppercase tracking-widest italic">Ingested on {new Date(candidate.createdAt).toLocaleDateString()}</p>
                </div>
            </div>

            {/* Assessment History Banner */}
            {hasHistory && (
                <div className={`mb-10 p-8 rounded-3xl relative overflow-hidden ${assessmentData.round1?.passed === false && assessmentData.round1?.completedAt
                    ? 'bg-gradient-to-r from-red-600/10 via-rose-600/5 to-orange-600/5 border-2 border-red-500/20'
                    : assessmentData.round1?.passed
                        ? 'bg-gradient-to-r from-green-600/10 via-emerald-600/5 to-teal-600/5 border-2 border-green-500/20'
                        : 'bg-gradient-to-r from-blue-600/10 via-indigo-600/5 to-purple-600/5 border-2 border-blue-500/20'
                    }`}>
                    <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-radial from-white/5 to-transparent rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                    <div className="relative z-10">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-xs font-black uppercase tracking-widest flex items-center gap-3" style={{ color: 'var(--text)' }}>
                                <ClipboardCheck className="w-5 h-5 text-blue-600" />
                                📋 Assessment History Record
                            </h3>
                            <span className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest ${assessmentData.round1?.passed === false && assessmentData.round1?.completedAt
                                ? 'bg-red-600 text-white'
                                : assessmentData.round1?.passed
                                    ? 'bg-green-600 text-white'
                                    : 'bg-blue-600 text-white'
                                }`}>
                                {assessmentData.round1?.passed === false && assessmentData.round1?.completedAt
                                    ? '❌ FAILED'
                                    : assessmentData.round1?.passed
                                        ? '✅ PASSED'
                                        : '⏳ IN PROGRESS'}
                            </span>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
                            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                                <p className="text-[9px] font-black uppercase tracking-widest opacity-40 mb-2">📅 Date</p>
                                <p className="text-sm font-black" style={{ color: 'var(--text)' }}>{assessmentData.round1?.completedAt ? new Date(assessmentData.round1.completedAt).toLocaleDateString() : 'N/A'}</p>
                            </div>
                            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                                <p className="text-[9px] font-black uppercase tracking-widest opacity-40 mb-2">🎯 Score</p>
                                <p className={`text-2xl font-black ${assessmentData.round1?.passed ? 'text-green-600' : 'text-red-600'}`}>{assessmentData.round1?.percentage ?? '-'}%</p>
                            </div>
                            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                                <p className="text-[9px] font-black uppercase tracking-widest opacity-40 mb-2">❓ Status</p>
                                <p className="text-sm font-black" style={{ color: 'var(--text)' }}>{assessmentData.round1?.passed ? 'QUALIFIED' : 'PENDING'}</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-10">
                {/* Left Column: AI & Assessment */}
                <div className="lg:col-span-1 space-y-10">
                    {/* Multi-Dimensional Scores */}
                    <div className="card shadow-2xl p-8 bg-slate-500/[0.02] border-none space-y-8">
                        <h3 className="text-[10px] font-black opacity-30 uppercase tracking-[0.2em] flex items-center gap-2">
                            <BrainCircuit className="w-4 h-4" /> PERFORMANCE METRICS
                        </h3>
                        {evalRes?.dimensionScores ? (
                            <div className="space-y-8">
                                <DimensionBar label="Technical Fit" score={evalRes.dimensionScores.technicalFit.score} justification={evalRes.dimensionScores.technicalFit.justification} />
                                <DimensionBar label="Experience Quality" score={evalRes.dimensionScores.experienceQuality.score} justification={evalRes.dimensionScores.experienceQuality.justification} />
                                <DimensionBar label="Cultural Fit" score={evalRes.dimensionScores.culturalFit.score} justification={evalRes.dimensionScores.culturalFit.justification} />
                            </div>
                        ) : (
                            <div className="text-center py-10 opacity-20">No metric data cached</div>
                        )}
                    </div>

                    {/* Score Card */}
                    <div className="card shadow-2xl overflow-hidden border-none p-8 bg-blue-600/[0.03] relative group">
                        <div className="absolute top-0 left-0 w-1 h-full bg-blue-600"></div>
                        <h3 className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em] mb-8 flex items-center gap-2">
                            <BrainCircuit className="w-4 h-4" /> COMPATIBILITY INDEX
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
                            <p className="text-[10px] font-bold text-center opacity-40 uppercase tracking-widest italic">Role convergence factor</p>
                        </div>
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

                {/* Right Column: Summaries & Breakdowns */}
                <div className="lg:col-span-3 space-y-10">
                    {/* Executive Summary */}
                    <div className="card shadow-2xl p-10 relative overflow-hidden bg-slate-500/[0.02] border-none">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/5 rounded-bl-full -mr-10 -mt-10"></div>
                        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] mb-8 opacity-30 flex items-center gap-4">
                            EXECUTIVE SYNTHESIS
                            <div className="h-px flex-1 bg-slate-500/5"></div>
                        </h3>
                        <p className="text-xl font-bold italic leading-relaxed opacity-80" style={{ color: 'var(--text)' }}>
                            "{candidate.executiveSummary || 'No data generated for this entity.'}"
                        </p>
                    </div>

                    {/* Experience & Skills Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
                        {/* STAR Experience Analysis */}
                        <div className="md:col-span-8 card shadow-2xl p-8 bg-slate-500/[0.02] border-none">
                            <h4 className="text-[9px] font-black opacity-30 uppercase tracking-widest mb-6 border-b border-slate-500/5 pb-4">Experience Analysis (STAR Method)</h4>
                            <p className="text-sm font-bold opacity-80 leading-relaxed font-sans" style={{ color: 'var(--text)' }}>
                                {evalRes?.structuredAnalysis?.experienceRelevance || candidate.aiAnalysis?.experienceMatch || 'N/A'}
                            </p>
                        </div>

                        {/* Technical Skills Match */}
                        <div className="md:col-span-4 card shadow-2xl p-8 bg-slate-500/[0.02] border-none">
                            <h4 className="text-[9px] font-black opacity-30 uppercase tracking-widest mb-6 border-b border-slate-500/5 pb-4">Skills Spectrum</h4>
                            <div className="flex flex-wrap gap-2">
                                {evalRes?.structuredAnalysis?.technicalSkillsMatch?.map((item: any, i: number) => (
                                    <div key={i} className="flex flex-col gap-1 w-full p-3 rounded-xl bg-slate-500/5 border border-slate-500/10 hover:bg-slate-500/10 transition-colors">
                                        <div className="flex justify-between items-center">
                                            <span className="text-[10px] font-black uppercase tracking-tight">{item.skill}</span>
                                            <span className={`text-[8px] font-black px-1.5 py-0.5 rounded uppercase ${item.proficiency === 'Expert' ? 'bg-green-600/20 text-green-500' :
                                                item.proficiency === 'Proficient' ? 'bg-blue-600/20 text-blue-500' :
                                                    item.proficiency === 'Familiar' ? 'bg-yellow-600/20 text-yellow-500' : 'bg-slate-600/20 text-slate-500'
                                                }`}>{item.proficiency}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Cross Functional / Pivot Analysis */}
                    {evalRes?.crossFunctionalAnalysis && (
                        <div className={`card shadow-2xl p-10 border-none relative overflow-hidden ${evalRes.crossFunctionalAnalysis.isPivot ? 'bg-indigo-600/[0.05]' : 'bg-slate-500/[0.02]'
                            }`}>
                            <div className="absolute top-0 right-0 p-8 opacity-5">
                                <Share2 className="w-16 h-16" />
                            </div>
                            <h3 className="text-[10px] font-black uppercase mb-10 tracking-[0.3em] flex items-center gap-4" style={{ color: evalRes.crossFunctionalAnalysis.isPivot ? 'var(--indigo-400)' : 'var(--text)' }}>
                                {evalRes.crossFunctionalAnalysis.isPivot ? '🔄 CROSS-FUNCTIONAL PIVOT ANALYSIS' : '➡️ CAREER TRAJECTORY ANALYSIS'}
                                <div className="h-px flex-1 bg-slate-500/10"></div>
                            </h3>
                            <p className="text-base font-bold italic opacity-70 mb-8 leading-relaxed">
                                {evalRes.crossFunctionalAnalysis.analysis}
                            </p>
                            <div className="flex flex-wrap gap-3">
                                {evalRes.crossFunctionalAnalysis.transferableSkills.map((skill: string, idx: number) => (
                                    <span key={idx} className="p-2 px-4 rounded-xl bg-slate-500/10 border border-slate-500/10 text-[9px] font-black uppercase tracking-widest opacity-60">
                                        {skill}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Suggested Questions */}
                    {candidate.suggestedQuestions && (
                        <div className="card shadow-2xl p-10 bg-indigo-600/[0.03] border-none relative overflow-hidden">
                            <h3 className="text-[10px] font-black text-indigo-600 uppercase mb-10 tracking-[0.3em] flex items-center gap-4">
                                INTELLIGENT INTERROGATION STRATEGY
                                <div className="h-px flex-1 bg-indigo-600/10"></div>
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                                {candidate.suggestedQuestions.technical?.length > 0 && (
                                    <div className="space-y-4">
                                        <p className="text-[8px] font-black text-indigo-600 uppercase tracking-[0.4em]">TECHNICAL VETTING</p>
                                        <div className="space-y-3">
                                            {candidate.suggestedQuestions.technical.map((q: string, i: number) => (
                                                <div key={i} className="p-4 rounded-2xl bg-slate-500/[0.03] border border-indigo-600/10 text-[10px] font-black uppercase tracking-tight leading-relaxed italic opacity-80" style={{ color: 'var(--text)' }}>
                                                    {q}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                {candidate.suggestedQuestions.behavioral?.length > 0 && (
                                    <div className="space-y-4">
                                        <p className="text-[8px] font-black text-blue-600 uppercase tracking-[0.4em]">CULTURAL DYNAMICS</p>
                                        <div className="space-y-3">
                                            {candidate.suggestedQuestions.behavioral.map((q: string, i: number) => (
                                                <div key={i} className="p-4 rounded-2xl bg-slate-500/[0.03] border border-blue-600/10 text-[10px] font-black uppercase tracking-tight leading-relaxed italic opacity-80" style={{ color: 'var(--text)' }}>
                                                    {q}
                                                </div>
                                            ))}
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
