
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { assessmentApi } from '@/lib/api';
import Quiz from '@/components/Quiz';
import { useAuth } from '@/context/AuthContext';
import { Brain, checkCircle, CheckCircle, XCircle, Play } from 'lucide-react';

type AssessmentState = 'START' | 'QUIZ' | 'RESULT';

interface QuizResult {
    score: number;
    total: number;
    passed: boolean;
    message: string;
}

export default function AssessmentPage() {
    const { user, refreshUser } = useAuth(); // refreshUser needed to update status in context if we passed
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
                <div className="text-center mb-10">
                    <div className="w-20 h-20 bg-blue-500/20 rounded-3xl flex items-center justify-center mx-auto mb-6 text-blue-400">
                        <Brain className="w-10 h-10" />
                    </div>
                    <h1 className="text-4xl font-bold text-white mb-4">Skill Assessment</h1>
                    <p className="text-slate-400 text-lg">
                        Verify your technical knowledge and qualify for the next interview stage.
                    </p>
                </div>

                <div className="bg-slate-800/50 rounded-2xl border border-slate-700 p-8 shadow-xl">
                    <h3 className="text-xl font-semibold text-white mb-4">Assessment Rules</h3>
                    <ul className="space-y-4 mb-8 text-slate-300">
                        <li className="flex items-start gap-3">
                            <span className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-sm font-bold flex-shrink-0">1</span>
                            You will be presented with 10 multiple-choice questions.
                        </li>
                        <li className="flex items-start gap-3">
                            <span className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-sm font-bold flex-shrink-0">2</span>
                            Questions cover Technical skills (React, Node.js) and Soft Skills.
                        </li>
                        <li className="flex items-start gap-3">
                            <span className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-sm font-bold flex-shrink-0">3</span>
                            You need a score of <span className="text-white font-bold">9 out of 10</span> to qualify.
                        </li>
                    </ul>

                    {error && (
                        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 mb-6 text-center">
                            {error}
                        </div>
                    )}

                    <div className="text-center">
                        <button
                            onClick={handleStart}
                            disabled={loading}
                            className="btn btn-primary px-8 py-3 text-lg w-full sm:w-auto"
                        >
                            {loading ? (
                                <span className="animate-spin">⟳ Loading...</span>
                            ) : (
                                <span className="flex items-center gap-2">
                                    Start Assessment <Play className="w-5 h-5" />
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
                <div className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 ${result.passed
                        ? 'bg-green-500/20 text-green-400'
                        : 'bg-red-500/20 text-red-400'
                    }`}>
                    {result.passed ? (
                        <CheckCircle className="w-12 h-12" />
                    ) : (
                        <XCircle className="w-12 h-12" />
                    )}
                </div>

                <h1 className="text-3xl font-bold text-white mb-2">
                    {result.passed ? 'Assessment Passed!' : 'Assessment Failed'}
                </h1>

                <p className="text-slate-400 mb-8 max-w-sm mx-auto">
                    {result.message}
                </p>

                <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 mb-8">
                    <div className="text-sm text-slate-400 mb-2">Your Score</div>
                    <div className={`text-5xl font-bold mb-2 ${result.passed ? 'text-green-400' : 'text-red-400'
                        }`}>
                        {result.score} <span className="text-2xl text-slate-500">/ {result.total}</span>
                    </div>

                    <div className="text-sm mt-4 p-2 rounded-lg bg-slate-700/50 inline-block px-4">
                        Required to pass: 9
                    </div>
                </div>

                <div className="flex gap-4 justify-center">
                    <button
                        onClick={() => setStatus('START')}
                        className="btn btn-secondary"
                    >
                        Try Again
                    </button>
                    <button
                        onClick={() => window.location.href = '/dashboard'}
                        className="btn btn-primary"
                    >
                        Go to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    return null;
}
