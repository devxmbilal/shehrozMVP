'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { interviewsApi } from '@/lib/api';
import { Interview } from '@/types';

export default function InterviewWorkspacePage() {
    const params = useParams();
    const router = useRouter();
    const [interview, setInterview] = useState<Interview | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [notes, setNotes] = useState('');

    useEffect(() => {
        const fetchInterview = async () => {
            try {
                const res = await interviewsApi.get(params.id as string);
                setInterview(res.data.interview);
                setNotes(res.data.interview.notes || '');
            } catch (error) {
                console.error('Failed to fetch interview:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchInterview();
    }, [params.id]);

    const handleScoreChange = (index: number, score: number) => {
        if (!interview) return;
        const newQuestions = [...interview.questions];
        newQuestions[index] = { ...newQuestions[index], score };
        setInterview({ ...interview, questions: newQuestions });
    };

    const handleAnswerChange = (index: number, answer: string) => {
        if (!interview) return;
        const newQuestions = [...interview.questions];
        newQuestions[index] = { ...newQuestions[index], answer };
        setInterview({ ...interview, questions: newQuestions });
    };

    const handleSave = async () => {
        if (!interview) return;
        setSaving(true);
        try {
            const avgScore = interview.questions.reduce((sum, q) => sum + (q.score || 0), 0) /
                interview.questions.filter(q => q.score).length || 0;

            await interviewsApi.updateScores(interview._id, {
                questions: interview.questions,
                notes,
                overallScore: Math.round(avgScore * 20), // Convert 1-5 to 0-100
            });
            alert('Saved successfully!');
        } catch (error) {
            console.error('Failed to save:', error);
        } finally {
            setSaving(false);
        }
    };

    const handleComplete = async (status: string) => {
        if (!interview) return;
        await handleSave();
        try {
            await interviewsApi.complete(interview._id, status);
            router.push('/interviews');
        } catch (error) {
            console.error('Failed to complete:', error);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
        );
    }

    if (!interview) return <div>Interview not found</div>;

    const candidate = interview.candidate as any;

    return (
        <div className="animate-fadeIn max-w-5xl mx-auto pb-20">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-6 mb-12">
                <div className="flex-1 w-full">
                    <button onClick={() => router.back()} className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40 hover:opacity-100 mb-4 flex items-center gap-2 transition-opacity">
                        <span className="text-sm">←</span> Return to session list
                    </button>
                    <h1 className="text-4xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>
                        Interview Suite: <span className="text-blue-600">{candidate?.name}</span>
                    </h1>
                    <p className="opacity-40 text-[10px] font-black uppercase tracking-widest mt-1 italic">{candidate?.email}</p>
                </div>
                <div className="flex gap-4 w-full sm:w-auto">
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="p-3 px-6 rounded-xl border border-slate-500/10 hover:bg-slate-500/5 transition-all text-[10px] font-black uppercase tracking-widest flex items-center gap-2"
                    >
                        {saving ? 'Syncing...' : '💾 PERSIST DATA'}
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-10">
                {/* Questions with AI Co-Pilot */}
                <div className="space-y-10">
                    {interview.questions.map((q, index) => (
                        <div key={index} className="card shadow-2xl overflow-hidden border-none p-0 bg-slate-500/[0.02] relative">
                            <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-600/20"></div>
                            <div className="p-10">
                                <div className="flex flex-col lg:flex-row items-start justify-between gap-8 mb-10">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-3">
                                            <span className="text-[10px] font-black text-blue-600 bg-blue-600/10 px-2 py-1 rounded uppercase tracking-widest">Protocol Phase {index + 1}</span>
                                            <div className="h-px w-12 bg-slate-500/10"></div>
                                        </div>
                                        <h3 className="text-2xl font-black uppercase tracking-tight leading-tight" style={{ color: 'var(--text)' }}>
                                            {q.question}
                                        </h3>
                                    </div>
                                    <div className="flex flex-col items-center sm:items-end shrink-0">
                                        <span className="text-[10px] opacity-30 uppercase font-black tracking-widest mb-4">Metric Score (1-5)</span>
                                        <div className="flex gap-2 bg-slate-500/5 p-2 rounded-2xl border border-slate-500/10 shadow-inner">
                                            {[1, 2, 3, 4, 5].map((score) => (
                                                <button
                                                    key={score}
                                                    onClick={() => handleScoreChange(index, score)}
                                                    className={`w-12 h-12 rounded-xl font-black text-base transition-all ${q.score === score
                                                        ? 'bg-blue-600 shadow-xl shadow-blue-600/30 text-white hover:scale-105'
                                                        : 'bg-transparent opacity-30 hover:opacity-100 hover:bg-slate-500/10'
                                                        }`}
                                                >
                                                    {score}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* AI CO-PILOT POINTERS */}
                                <div className="bg-blue-600/[0.03] border border-blue-600/10 rounded-2xl p-8 mb-10 relative overflow-hidden group">
                                    <div className="absolute -top-4 -right-4 w-24 h-24 bg-blue-600/5 rounded-full blur-2xl group-hover:bg-blue-600/10 transition-colors"></div>
                                    <h4 className="text-[10px] font-black text-blue-600 uppercase mb-5 flex items-center justify-between">
                                        <span className="flex items-center gap-2">✨ INTELLIGENT CO-PILOT GUIDANCE</span>
                                        <span className="opacity-20 italic">REAL-TIME ANALYSIS</span>
                                    </h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-4">
                                            <div className="flex items-start gap-3">
                                                <span className="text-lg mt-0.5">🎯</span>
                                                <p className="text-xs font-bold uppercase tracking-tight opacity-70" style={{ color: 'var(--text)' }}>
                                                    Target Concepts: <span className="opacity-40 italic">{q.question.includes('React') ? 'Hooks, State, Virtual DOM' : 'Outcome Orientation, Problem Synthesis'}</span>
                                                </p>
                                            </div>
                                        </div>
                                        <div className="space-y-4">
                                            <div className="flex items-start gap-3">
                                                <span className="text-lg mt-0.5">💡</span>
                                                <p className="text-xs font-bold uppercase tracking-tight opacity-70" style={{ color: 'var(--text)' }}>
                                                    Vetting Strategy: <span className="opacity-40 italic">Enforce STAR methodology (Situation, Task, Action, Result)</span>
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="relative">
                                    <textarea
                                        value={q.answer || ''}
                                        onChange={(e) => handleAnswerChange(index, e.target.value)}
                                        className="input bg-slate-500/[0.03] border-none min-h-[160px] focus:shadow-2xl transition-all p-6 font-bold text-sm tracking-tight shadow-inner"
                                        placeholder="Synthesize candidate's response and logistical observations here..."
                                        style={{ background: 'var(--surface-hover)', color: 'var(--text)' }}
                                    />
                                    <div className="absolute bottom-4 right-4 text-[8px] font-black opacity-10 uppercase tracking-widest">Observation Log</div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Overall Notes */}
                <div className="card shadow-2xl p-10 mt-10 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/5 rounded-bl-full -mr-10 -mt-10"></div>
                    <div className="flex items-center gap-4 mb-8">
                        <div className="w-1.5 h-6 bg-blue-600"></div>
                        <h3 className="text-xl font-black uppercase tracking-widest" style={{ color: 'var(--text)' }}>Executive Summary</h3>
                    </div>
                    <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="input min-h-[180px] p-6 font-bold text-sm border-none shadow-inner"
                        placeholder="Consolidated final observations, risk factors, and strategic strengths..."
                        style={{ background: 'var(--surface-hover)', color: 'var(--text)' }}
                    />
                </div>

                {/* Actions */}
                <div className="card bg-slate-500/[0.02] border-none shadow-2xl p-10 flex flex-col sm:flex-row justify-between items-center gap-8 mt-10">
                    <div className="flex flex-col text-center sm:text-left">
                        <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-30 mb-2">Final Protocol Status</span>
                        <p className="font-bold text-sm uppercase tracking-tight" style={{ color: 'var(--text)' }}>Awaiting Recruitment Decision</p>
                    </div>
                    <div className="flex flex-wrap justify-center gap-4">
                        <button onClick={() => handleComplete('REJECTED')} className="p-4 px-8 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[10px] font-black uppercase tracking-widest shadow-xl shadow-red-600/20 transition-all hover:scale-105">
                            ❌ TERMINATE CANDIDACY
                        </button>
                        <button onClick={() => handleComplete('SHORTLISTED')} className="p-4 px-8 rounded-xl border border-slate-500/10 hover:bg-slate-500/5 text-[10px] font-black uppercase tracking-widest transition-all">
                            📋 ARCHIVE TO POOL
                        </button>
                        <button onClick={() => handleComplete('SELECTED')} className="p-4 px-10 rounded-xl bg-green-600 hover:bg-green-700 text-white text-[10px] font-black uppercase tracking-widest shadow-xl shadow-green-600/20 transition-all hover:scale-105 border-none">
                            ✅ FORMAL SELECTION
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
