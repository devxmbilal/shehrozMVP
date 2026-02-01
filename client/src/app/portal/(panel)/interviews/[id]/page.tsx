'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Clock, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';

interface Question {
    question: string;
    options: string[];
    difficulty: string;
}

interface Assessment {
    _id: string;
    status: string;
    round1: {
        questions: Question[];
        score?: number;
        percentage?: number;
        passed?: boolean;
        attempts: number;
        completedAt?: string;
        expiresAt?: string;
    };
    round2?: {
        questions: Question[];
        score?: number;
        percentage?: number;
        passed?: boolean;
        completedAt?: string;
    };
    job: {
        _id: string;
        title: string;
    };
    candidate: {
        name: string;
    };
}

export default function TakeAssessmentPage() {
    const params = useParams();
    const router = useRouter();
    const [assessment, setAssessment] = useState<Assessment | null>(null);
    const [loading, setLoading] = useState(true);
    const [currentQuestion, setCurrentQuestion] = useState(0);
    const [answers, setAnswers] = useState<Record<string, number>>({});
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState<any>(null);
    const [timeLeft, setTimeLeft] = useState(900); // 15 minutes
    const [error, setError] = useState('');

    // Fetch assessment
    useEffect(() => {
        const fetchAssessment = async () => {
            try {
                const token = localStorage.getItem('candidateToken');
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/candidate/assessments/${params.id}`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                const data = await res.json();

                if (!res.ok) {
                    setError(data.error || 'Failed to load assessment');
                    return;
                }

                setAssessment(data.assessment);

                // Calculate time left if round in progress
                if (data.assessment.round1.expiresAt && !data.assessment.round1.completedAt) {
                    const expiresAt = new Date(data.assessment.round1.expiresAt).getTime();
                    const now = Date.now();
                    const remaining = Math.max(0, Math.floor((expiresAt - now) / 1000));
                    setTimeLeft(remaining);
                }
            } catch (error) {
                console.error('Failed to fetch assessment:', error);
                setError('Failed to load assessment');
            } finally {
                setLoading(false);
            }
        };
        fetchAssessment();
    }, [params.id]);

    // Timer
    useEffect(() => {
        if (timeLeft <= 0 || result) return;

        const timer = setInterval(() => {
            setTimeLeft((prev) => {
                if (prev <= 1) {
                    clearInterval(timer);
                    handleSubmit(); // Auto-submit when time runs out
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [timeLeft, result]);

    const handleAnswerSelect = (optionIndex: number) => {
        setAnswers((prev) => ({
            ...prev,
            [currentQuestion.toString()]: optionIndex,
        }));
    };

    const handleSubmit = async () => {
        if (submitting || !assessment) return;
        setSubmitting(true);

        try {
            const token = localStorage.getItem('candidateToken');
            const round = assessment.round1.completedAt ? 'round2' : 'round1';

            const res = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/candidate/assessments/${params.id}/${round}/submit`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ answers }),
                }
            );

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to submit');
            }

            setResult(data.result);
        } catch (error: any) {
            setError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="max-w-2xl mx-auto text-center py-20">
                <AlertTriangle className="w-16 h-16 mx-auto mb-6 text-red-500" />
                <h1 className="text-2xl font-black uppercase mb-4" style={{ color: 'var(--text)' }}>Error</h1>
                <p className="opacity-60 mb-8">{error}</p>
                <button onClick={() => router.back()} className="btn btn-secondary">
                    Go Back
                </button>
            </div>
        );
    }

    if (!assessment) {
        return (
            <div className="text-center py-20">
                <p className="opacity-30 font-black uppercase text-[10px] tracking-widest italic">Assessment not found</p>
            </div>
        );
    }

    // Show result after submission
    if (result) {
        return (
            <div className="max-w-2xl mx-auto animate-fadeIn">
                <div className="card shadow-2xl p-12 text-center border-none bg-slate-500/[0.02]">
                    {result.passed ? (
                        <>
                            <div className="w-24 h-24 rounded-full bg-green-600/20 flex items-center justify-center mx-auto mb-8">
                                <CheckCircle className="w-12 h-12 text-green-600" />
                            </div>
                            <h1 className="text-4xl font-black uppercase tracking-tight text-green-600 mb-4">
                                Congratulations!
                            </h1>
                            <p className="text-lg opacity-60 mb-8">You passed the assessment!</p>
                        </>
                    ) : (
                        <>
                            <div className="w-24 h-24 rounded-full bg-red-600/20 flex items-center justify-center mx-auto mb-8">
                                <XCircle className="w-12 h-12 text-red-600" />
                            </div>
                            <h1 className="text-4xl font-black uppercase tracking-tight text-red-600 mb-4">
                                Not Passed
                            </h1>
                            <p className="text-lg opacity-60 mb-8">Unfortunately, you didn't pass this time.</p>
                        </>
                    )}

                    <div className="grid grid-cols-2 gap-6 mb-10">
                        <div className="p-6 rounded-2xl bg-blue-600/5">
                            <p className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-2">Your Score</p>
                            <p className="text-4xl font-black text-blue-600">{result.percentage}%</p>
                        </div>
                        <div className="p-6 rounded-2xl bg-slate-500/5">
                            <p className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-2">Correct Answers</p>
                            <p className="text-4xl font-black" style={{ color: 'var(--text)' }}>
                                {result.score}/{result.totalQuestions}
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={() => router.push('/portal/interviews')}
                        className="btn btn-primary"
                    >
                        Back to Interviews
                    </button>
                </div>
            </div>
        );
    }

    // Determine which round's questions to show
    const currentRound = assessment.round1.completedAt ? 'round2' : 'round1';
    const questions = currentRound === 'round1'
        ? assessment.round1.questions
        : (assessment.round2?.questions || []);

    if (questions.length === 0) {
        return (
            <div className="text-center py-20">
                <p className="opacity-30 font-black uppercase text-[10px] tracking-widest italic mb-4">
                    No questions available
                </p>
                <button onClick={() => router.back()} className="btn btn-secondary">
                    Go Back
                </button>
            </div>
        );
    }

    const currentQ = questions[currentQuestion];

    return (
        <div className="animate-fadeIn max-w-4xl mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <button
                        onClick={() => router.back()}
                        className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40 hover:opacity-100 transition-opacity flex items-center gap-2 mb-2"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back
                    </button>
                    <h1 className="text-3xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>
                        {currentRound === 'round1' ? 'Round 1: Easy MCQs' : 'Round 2: Hard MCQs'}
                    </h1>
                    <p className="text-sm opacity-40">{assessment.job?.title}</p>
                </div>
                <div className="text-right">
                    <div className={`text-3xl font-black ${timeLeft < 60 ? 'text-red-600' : 'text-blue-600'}`}>
                        {formatTime(timeLeft)}
                    </div>
                    <p className="text-[10px] font-black uppercase tracking-widest opacity-40">
                        {currentQuestion + 1}/{questions.length}
                    </p>
                </div>
            </div>

            {/* Progress Bar */}
            <div className="mb-8">
                <div className="h-2 bg-slate-500/10 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-gradient-to-r from-blue-600 to-purple-600 transition-all duration-300"
                        style={{ width: `${((currentQuestion + 1) / questions.length) * 100}%` }}
                    />
                </div>
            </div>

            {/* Question Card */}
            <div className="card shadow-2xl p-10 border-none bg-slate-500/[0.02] mb-8">
                <div className="flex items-start gap-4 mb-8">
                    <span className="text-2xl font-black text-blue-600">Q{currentQuestion + 1}</span>
                    <h2 className="text-xl font-bold leading-relaxed" style={{ color: 'var(--text)' }}>
                        {currentQ.question}
                    </h2>
                </div>

                <div className="space-y-4">
                    {currentQ.options.map((option, index) => {
                        const isSelected = answers[currentQuestion.toString()] === index;
                        const optionLetter = ['A', 'B', 'C', 'D'][index];

                        return (
                            <button
                                key={index}
                                onClick={() => handleAnswerSelect(index)}
                                className={`w-full text-left p-5 rounded-xl border-2 transition-all ${isSelected
                                        ? 'border-blue-600 bg-blue-600/10'
                                        : 'border-slate-500/10 hover:border-blue-600/30 hover:bg-blue-600/5'
                                    }`}
                            >
                                <div className="flex items-center gap-4">
                                    <span className={`w-10 h-10 rounded-lg flex items-center justify-center font-black ${isSelected ? 'bg-blue-600 text-white' : 'bg-slate-500/10'
                                        }`}>
                                        {optionLetter}
                                    </span>
                                    <span className="font-medium" style={{ color: 'var(--text)' }}>
                                        {option}
                                    </span>
                                </div>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between">
                <button
                    onClick={() => setCurrentQuestion((prev) => Math.max(0, prev - 1))}
                    disabled={currentQuestion === 0}
                    className="btn btn-secondary disabled:opacity-30"
                >
                    Previous
                </button>

                <div className="flex gap-2">
                    {questions.map((_, index) => (
                        <button
                            key={index}
                            onClick={() => setCurrentQuestion(index)}
                            className={`w-8 h-8 rounded-lg text-xs font-black ${currentQuestion === index
                                    ? 'bg-blue-600 text-white'
                                    : answers[index.toString()] !== undefined
                                        ? 'bg-green-600/20 text-green-600'
                                        : 'bg-slate-500/10'
                                }`}
                        >
                            {index + 1}
                        </button>
                    ))}
                </div>

                {currentQuestion === questions.length - 1 ? (
                    <button
                        onClick={handleSubmit}
                        disabled={submitting || Object.keys(answers).length < questions.length}
                        className="px-8 py-3 rounded-xl bg-gradient-to-r from-green-600 to-emerald-600 text-white font-black uppercase text-[10px] tracking-widest shadow-lg shadow-green-600/20 hover:scale-105 transition-transform disabled:opacity-50"
                    >
                        {submitting ? 'Submitting...' : 'Submit Answers'}
                    </button>
                ) : (
                    <button
                        onClick={() => setCurrentQuestion((prev) => Math.min(questions.length - 1, prev + 1))}
                        className="btn btn-primary"
                    >
                        Next
                    </button>
                )}
            </div>

            {/* Answer Status */}
            <div className="mt-8 p-4 rounded-xl bg-slate-500/5 text-center">
                <p className="text-[10px] font-black uppercase tracking-widest opacity-40">
                    {Object.keys(answers).length} of {questions.length} questions answered
                </p>
            </div>
        </div>
    );
}
