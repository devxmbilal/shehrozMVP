
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { assessmentApi } from '@/lib/api';
import Quiz from '@/components/Quiz';
import { useAuth } from '@/context/AuthContext';
import { Brain, CheckCircle, XCircle, Play } from 'lucide-react';

type AssessmentState = 'START' | 'QUIZ' | 'RESULT';

interface QuizResult {
    score: number;
    total: number;
    passed: boolean;
    message: string;
}

export default function AssessmentPage() {
    const { user } = useAuth();
    const [status, setStatus] = useState<AssessmentState>('START');
    const [questions, setQuestions] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState<QuizResult | null>(null);
    const [error, setError] = useState('');

    const fetchQuestions = async () => {
        setLoading(true);
        try {
            const res = await assessmentApi.getQuestions();
            setQuestions(res.data.questions);
            setStatus('QUIZ');
        } catch (err) {
            console.error('Failed to fetch questions:', err);
            setError('Failed to load assessment. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleStart = () => {
        fetchQuestions();
    };

    const handleSubmit = async (answers: Record<string, number>) => {
        setSubmitting(true);
        try {
            const res = await assessmentApi.submit(answers);
            setResult(res.data);
            setStatus('RESULT');

            // Allow time for server update to propagate or just refresh immediately
            if (res.data.passed) {
                // Optional: Trigger user refresh to show new status in UI if we had badges
            }
        } catch (err) {
            console.error('Failed to submit assessment:', err);
            setError('Failed to submit assessment. Please save your answers and try again.');
        } finally {
            setSubmitting(false);
        }
    };

    // Render Start Screen
    if (status === 'START') {
        return (
            <div className="max-w-2xl mx-auto pt-10 animate-fadeIn">
                <div className="text-center mb-12">
                    <div className="w-24 h-24 bg-blue-600/10 rounded-3xl flex items-center justify-center mx-auto mb-8 text-blue-600 shadow-xl shadow-blue-600/5">
                        <Brain className="w-12 h-12" />
                    </div>
                    <h1 className="text-4xl font-black uppercase tracking-tight mb-2" style={{ color: 'var(--text)' }}>Vetting Protocol</h1>
                    <p className="opacity-60 text-lg font-medium italic">
                        Validate technical proficiency and qualify for advanced placement.
                    </p>
                </div>

                <div className="card shadow-2xl p-10 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-blue-600 opacity-20"></div>
                    <h3 className="text-xl font-black uppercase tracking-widest mb-8 opacity-40">System Requirements</h3>
                    <ul className="space-y-6 mb-12">
                        <li className="flex items-start gap-4">
                            <span className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center text-xs font-black flex-shrink-0 shadow-lg shadow-blue-600/20 uppercase tracking-tighter">01</span>
                            <div className="flex flex-col">
                                <span className="font-bold text-sm uppercase tracking-tight" style={{ color: 'var(--text)' }}>Objective Evaluation</span>
                                <span className="text-[10px] font-black opacity-30 uppercase tracking-widest mt-0.5">10 algorithmically selected questions</span>
                            </div>
                        </li>
                        <li className="flex items-start gap-4">
                            <span className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center text-xs font-black flex-shrink-0 shadow-lg shadow-blue-600/20 uppercase tracking-tighter">02</span>
                            <div className="flex flex-col">
                                <span className="font-bold text-sm uppercase tracking-tight" style={{ color: 'var(--text)' }}>Domain Coverage</span>
                                <span className="text-[10px] font-black opacity-30 uppercase tracking-widest mt-0.5">Fullstack Engineering & Behavioral dynamics</span>
                            </div>
                        </li>
                        <li className="flex items-start gap-4">
                            <span className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center text-xs font-black flex-shrink-0 shadow-lg shadow-blue-600/20 uppercase tracking-tighter">03</span>
                            <div className="flex flex-col">
                                <span className="font-bold text-sm uppercase tracking-tight" style={{ color: 'var(--text)' }}>Compliance Threshold</span>
                                <span className="text-[10px] font-black opacity-30 uppercase tracking-widest mt-0.5">Minimum score requirement: <span className="text-blue-600 font-black">90% accuracy</span></span>
                            </div>
                        </li>
                    </ul>

                    {error && (
                        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-500 mb-8 text-center font-black uppercase text-[10px] tracking-widest animate-shake">
                            {error}
                        </div>
                    )}

                    <div className="text-center">
                        <button
                            onClick={handleStart}
                            disabled={loading}
                            className="btn btn-primary px-10 py-5 text-sm w-full font-black uppercase tracking-[0.2em] shadow-2xl shadow-blue-600/30 group"
                        >
                            {loading ? (
                                <span className="flex items-center justify-center gap-3">
                                    <span className="animate-spin text-xl">⟳</span>
                                    Syncing protocol...
                                </span>
                            ) : (
                                <span className="flex items-center justify-center gap-3">
                                    Initialize Vetting <Play className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                </span>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // Render Quiz
    if (status === 'QUIZ') {
        return (
            <div className="animate-fadeIn">
                <Quiz
                    questions={questions}
                    onSubmit={handleSubmit}
                    submitting={submitting}
                />
            </div>
        );
    }

    // Render Result
    if (status === 'RESULT' && result) {
        return (
            <div className="max-w-xl mx-auto pt-10 text-center animate-fadeIn">
                <div className={`w-28 h-28 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-2xl ${result.passed
                    ? 'bg-green-500/10 text-green-500 shadow-green-500/10'
                    : 'bg-red-500/10 text-red-500 shadow-red-500/10'
                    }`}>
                    {result.passed ? (
                        <CheckCircle className="w-14 h-14" />
                    ) : (
                        <XCircle className="w-14 h-14" />
                    )}
                </div>

                <h1 className="text-4xl font-black uppercase tracking-tight mb-4" style={{ color: 'var(--text)' }}>
                    {result.passed ? 'Protocol Passed' : 'Minimum Threshold Not Met'}
                </h1>

                <p className="opacity-40 text-sm font-bold uppercase tracking-widest mb-12 max-w-sm mx-auto italic">
                    {result.message}
                </p>

                <div className="card shadow-2xl p-8 mb-12 relative overflow-hidden" style={{ background: 'var(--surface-hover)' }}>
                    <div className="text-[10px] font-black uppercase tracking-widest opacity-30 mb-4 italic">Performance data sync</div>
                    <div className={`text-7xl font-black mb-4 tracking-tighter ${result.passed ? 'text-green-500' : 'text-red-500'}`}>
                        {result.score}<span className="text-2xl opacity-20 ml-2">/ {result.total}</span>
                    </div>

                    <div className="text-[10px] font-black mt-4 p-3 rounded-xl bg-slate-500/5 text-blue-600 inline-block px-8 uppercase tracking-[0.2em] border border-blue-600/10">
                        Accuracy Tier: {result.passed ? 'Elite' : 'Insufficient'}
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                    <button
                        onClick={() => setStatus('START')}
                        className="btn btn-secondary px-8 font-black uppercase text-[10px] tracking-widest"
                    >
                        Re-initialize
                    </button>
                    <button
                        onClick={() => window.location.href = '/dashboard'}
                        className="btn btn-primary px-10 font-black uppercase text-[10px] tracking-widest shadow-xl shadow-blue-600/20"
                    >
                        Return to Command Center
                    </button>
                </div>
            </div>
        );
    }

    return null;
}
