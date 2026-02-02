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
    Trophy
} from 'lucide-react';

export default function CandidateDetailPage() {
    const params = useParams();
    const router = useRouter();
    const [candidate, setCandidate] = useState<any | null>(null);
    const [loading, setLoading] = useState(true);
    const [assessmentData, setAssessmentData] = useState<any | null>(null);
    const [startingAssessment, setStartingAssessment] = useState(false);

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

    const assessment = candidate.assessmentResults;

    // Check if candidate has any assessment history (passed or failed)
    const hasAssessmentHistory = assessmentData && (assessmentData.round1?.completedAt || assessmentData.status);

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

            {/* Assessment History Banner - Shows for candidates with completed/failed assessments */}
            {hasAssessmentHistory && (
                <div className={`mb-10 p-8 rounded-3xl relative overflow-hidden ${assessmentData.round1?.passed === false && assessmentData.round1?.completedAt
                        ? 'bg-gradient-to-r from-red-600/10 via-rose-600/5 to-orange-600/5 border-2 border-red-500/20'
                        : assessmentData.round1?.passed
                            ? 'bg-gradient-to-r from-green-600/10 via-emerald-600/5 to-teal-600/5 border-2 border-green-500/20'
                            : 'bg-gradient-to-r from-blue-600/10 via-indigo-600/5 to-purple-600/5 border-2 border-blue-500/20'
                    }`}>
                    {/* Decorative */}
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
                            {/* Attempt Date */}
                            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                                <p className="text-[9px] font-black uppercase tracking-widest opacity-40 mb-2">📅 Attempt Date</p>
                                <p className="text-sm font-black" style={{ color: 'var(--text)' }}>
                                    {assessmentData.round1?.completedAt
                                        ? new Date(assessmentData.round1.completedAt).toLocaleDateString()
                                        : assessmentData.round1?.startedAt
                                            ? new Date(assessmentData.round1.startedAt).toLocaleDateString()
                                            : 'N/A'
                                    }
                                </p>
                            </div>

                            {/* Round 1 Score */}
                            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                                <p className="text-[9px] font-black uppercase tracking-widest opacity-40 mb-2">🎯 Round 1 Score</p>
                                <p className={`text-2xl font-black ${assessmentData.round1?.passed ? 'text-green-600' :
                                        assessmentData.round1?.completedAt ? 'text-red-600' : 'text-blue-600'
                                    }`}>
                                    {assessmentData.round1?.percentage ?? '-'}%
                                </p>
                            </div>

                            {/* Questions Answered */}
                            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                                <p className="text-[9px] font-black uppercase tracking-widest opacity-40 mb-2">❓ Questions</p>
                                <p className="text-sm font-black" style={{ color: 'var(--text)' }}>
                                    {assessmentData.round1?.score ?? '-'} / {assessmentData.round1?.totalQuestions ?? '-'} Correct
                                </p>
                            </div>

                            {/* Pass Threshold */}
                            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                                <p className="text-[9px] font-black uppercase tracking-widest opacity-40 mb-2">📊 Pass Threshold</p>
                                <p className="text-sm font-black" style={{ color: 'var(--text)' }}>
                                    60% Required
                                </p>
                            </div>

                            {/* Attempts */}
                            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                                <p className="text-[9px] font-black uppercase tracking-widest opacity-40 mb-2">🔄 Attempts</p>
                                <p className="text-sm font-black" style={{ color: 'var(--text)' }}>
                                    {assessmentData.round1?.attempts ?? 1} / Max
                                </p>
                            </div>
                        </div>

                        {/* Failure Reason if Failed */}
                        {assessmentData.round1?.passed === false && assessmentData.round1?.completedAt && (
                            <div className="mt-6 p-4 rounded-2xl bg-red-600/10 border border-red-500/20">
                                <p className="text-xs font-bold text-red-600 flex items-center gap-2">
                                    <XCircle className="w-4 h-4" />
                                    <span className="font-black uppercase tracking-widest">Failure Reason:</span>
                                    Candidate scored {assessmentData.round1?.percentage}% which is below the required 60% pass threshold for Round 1.
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            )}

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

                    {/* Assessment Status Card */}
                    <div className="card shadow-2xl p-8 relative overflow-hidden bg-slate-500/[0.02] border-none">
                        <div className="absolute top-0 right-0 p-4 opacity-5">
                            <ClipboardCheck className="w-12 h-12" />
                        </div>
                        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] mb-8 opacity-30 flex items-center gap-2">
                            ASSESSMENT PROTOCOL
                        </h3>

                        {assessmentData ? (
                            <div className="space-y-6">
                                {/* Round 1 */}
                                <div className={`p-4 rounded-xl border-2 ${assessmentData.round1.passed || assessmentData.overrideRound1
                                    ? 'border-green-500/20 bg-green-500/5'
                                    : assessmentData.round1.completedAt
                                        ? 'border-red-500/20 bg-red-500/5'
                                        : 'border-blue-500/20 bg-blue-500/5'
                                    }`}>
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="text-[9px] font-black uppercase tracking-widest opacity-60">Round 1 (Easy)</span>
                                        {assessmentData.round1.completedAt && (
                                            <span className={`text-[9px] font-black uppercase ${assessmentData.round1.passed || assessmentData.overrideRound1 ? 'text-green-600' : 'text-red-600'
                                                }`}>
                                                {assessmentData.round1.percentage}% {assessmentData.overrideRound1 && '(OVERRIDE)'}
                                            </span>
                                        )}
                                    </div>
                                    {!assessmentData.round1.completedAt ? (
                                        <button
                                            onClick={() => router.push(`/candidates/${candidate._id}/assessment`)}
                                            className="w-full py-2 bg-blue-600 text-white rounded-lg text-[9px] font-black uppercase tracking-widest hover:bg-blue-700 transition-colors"
                                        >
                                            Start Round 1
                                        </button>
                                    ) : (
                                        <div className="flex items-center gap-2">
                                            {assessmentData.round1.passed || assessmentData.overrideRound1 ? (
                                                <div className="flex items-center gap-1 text-green-600">
                                                    <CheckCircle className="w-4 h-4" />
                                                    <span className="text-[10px] font-black">PASSED</span>
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-1 text-red-600">
                                                    <XCircle className="w-4 h-4" />
                                                    <span className="text-[10px] font-black">FAILED</span>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* Round 2 */}
                                <div className={`p-4 rounded-xl border-2 ${assessmentData.round2.passed || assessmentData.overrideRound2
                                    ? 'border-green-500/20 bg-green-500/5'
                                    : assessmentData.round2.completedAt
                                        ? 'border-red-500/20 bg-red-500/5'
                                        : (assessmentData.round1.passed || assessmentData.overrideRound1)
                                            ? 'border-indigo-500/20 bg-indigo-500/5'
                                            : 'border-slate-500/10 bg-slate-500/5 opacity-50'
                                    }`}>
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="text-[9px] font-black uppercase tracking-widest opacity-60">Round 2 (Hard)</span>
                                        {assessmentData.round2.completedAt && (
                                            <span className={`text-[9px] font-black uppercase ${assessmentData.round2.passed || assessmentData.overrideRound2 ? 'text-green-600' : 'text-red-600'
                                                }`}>
                                                {assessmentData.round2.percentage}% {assessmentData.overrideRound2 && '(OVERRIDE)'}
                                            </span>
                                        )}
                                    </div>
                                    {(assessmentData.round1.passed || assessmentData.overrideRound1) && !assessmentData.round2.completedAt ? (
                                        <button
                                            onClick={() => router.push(`/candidates/${candidate._id}/assessment`)}
                                            className="w-full py-2 bg-indigo-600 text-white rounded-lg text-[9px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-colors"
                                        >
                                            Start Round 2
                                        </button>
                                    ) : assessmentData.round2.completedAt ? (
                                        <div className="flex items-center gap-2">
                                            {assessmentData.round2.passed || assessmentData.overrideRound2 ? (
                                                <div className="flex items-center gap-1 text-green-600">
                                                    <CheckCircle className="w-4 h-4" />
                                                    <span className="text-[10px] font-black">PASSED</span>
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-1 text-red-600">
                                                    <XCircle className="w-4 h-4" />
                                                    <span className="text-[10px] font-black">FAILED</span>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <span className="text-[9px] font-black uppercase tracking-widest opacity-30 flex items-center gap-1">
                                            <ShieldAlert className="w-3 h-3" /> Locked
                                        </span>
                                    )}
                                </div>

                                {/* Round 3 */}
                                <div className={`p-4 rounded-xl border-2 ${assessmentData.round3.passed
                                    ? 'border-green-500/20 bg-green-500/5'
                                    : assessmentData.round3.completedAt
                                        ? 'border-red-500/20 bg-red-500/5'
                                        : (assessmentData.round2.passed || assessmentData.overrideRound2)
                                            ? 'border-purple-500/20 bg-purple-500/5'
                                            : 'border-slate-500/10 bg-slate-500/5 opacity-50'
                                    }`}>
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="text-[9px] font-black uppercase tracking-widest opacity-60">Round 3 (Interview)</span>
                                    </div>
                                    {(assessmentData.round2.passed || assessmentData.overrideRound2) && !assessmentData.round3.completedAt ? (
                                        assessmentData.round3.scheduledAt ? (
                                            <div className="text-center">
                                                <p className="text-[9px] font-black uppercase text-purple-600 mb-2">
                                                    Scheduled: {new Date(assessmentData.round3.scheduledAt).toLocaleDateString()}
                                                </p>
                                                <button
                                                    onClick={() => router.push(`/assessments`)}
                                                    className="w-full py-1 bg-purple-600/10 text-purple-600 rounded text-[8px] font-black uppercase tracking-widest hover:bg-purple-600/20 transition-colors"
                                                >
                                                    Manage
                                                </button>
                                            </div>
                                        ) : (
                                            <button
                                                onClick={() => router.push(`/assessments`)}
                                                className="w-full py-2 bg-purple-600 text-white rounded-lg text-[9px] font-black uppercase tracking-widest hover:bg-purple-700 transition-colors"
                                            >
                                                Schedule Interview
                                            </button>
                                        )
                                    ) : assessmentData.round3.completedAt ? (
                                        <div className="flex items-center gap-2">
                                            {assessmentData.round3.passed ? (
                                                <div className="flex items-center gap-1 text-green-600">
                                                    <Trophy className="w-4 h-4" />
                                                    <span className="text-[10px] font-black">HIRED</span>
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-1 text-red-600">
                                                    <XCircle className="w-4 h-4" />
                                                    <span className="text-[10px] font-black">REJECTED</span>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <span className="text-[9px] font-black uppercase tracking-widest opacity-30 flex items-center gap-1">
                                            <ShieldAlert className="w-3 h-3" /> Locked
                                        </span>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-8">
                                <button
                                    onClick={handleStartAssessment}
                                    disabled={startingAssessment}
                                    className="px-6 py-3 bg-blue-600 text-white rounded-xl shadow-lg shadow-blue-600/20 font-black uppercase text-[10px] tracking-widest hover:scale-105 transition-transform disabled:opacity-50"
                                >
                                    {startingAssessment ? 'Initializing...' : 'Initialize Protocol'}
                                </button>
                                <p className="text-[8px] font-black opacity-30 uppercase tracking-widest mt-4">Start 3-Round Vetting Process</p>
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
