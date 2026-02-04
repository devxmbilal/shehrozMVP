'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Clock, CheckCircle, XCircle, AlertTriangle, Loader2, ArrowRight, ArrowLeft, Send } from 'lucide-react';

interface Question {
    question: string;
    options: string[];
    difficulty: string;
}

interface AssessmentData {
    _id: string;
    status: string;
    candidate: { _id: string; name: string; email: string };
    job: { _id: string; title: string; description?: string };
    company: { _id: string; name: string; logo?: string };
    round1: {
        totalQuestions: number;
        questions: Question[];
        attempts: number;
        startedAt?: string;
        expiresAt?: string;
    };
    tokenExpiresAt: string;
}

interface Config {
    passPercentage: number;
    timeLimit: number;
}

interface Result {
    score: number;
    total: number;
    percentage: number;
    passed: boolean;
    passPercentage: number;
}

export default function PublicAssessmentPage() {
    const params = useParams();
    const router = useRouter();
    const token = params.token as string;

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [assessment, setAssessment] = useState<AssessmentData | null>(null);
    const [config, setConfig] = useState<Config | null>(null);

    // Test state
    const [testStarted, setTestStarted] = useState(false);
    const [currentQuestion, setCurrentQuestion] = useState(0);
    const [answers, setAnswers] = useState<Record<string, number>>({});
    const [timeLeft, setTimeLeft] = useState<number>(0);
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState<Result | null>(null);

    // Email verification state
    const [isVerified, setIsVerified] = useState(false);
    const [verifying, setVerifying] = useState(false);
    const [verificationEmail, setVerificationEmail] = useState('');

    const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

    // Fetch assessment data
    useEffect(() => {
        const fetchAssessment = async () => {
            try {
                const res = await fetch(`${API_BASE}/api/public-assessment/token/${token}`);
                const data = await res.json();

                if (!res.ok) {
                    setError(data.error || 'Failed to load assessment');
                    return;
                }

                setAssessment(data.assessment);
                setConfig(data.config);

                // Check if already in progress
                if (data.assessment.status === 'ROUND1_IN_PROGRESS') {
                    setTestStarted(true);
                    // Calculate remaining time
                    const expiresAt = new Date(data.assessment.round1.expiresAt).getTime();
                    const remaining = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
                    setTimeLeft(remaining);
                }
            } catch (err) {
                setError('Failed to connect to server');
            } finally {
                setLoading(false);
            }
        };

        fetchAssessment();
    }, [token, API_BASE]);

    // Timer countdown
    useEffect(() => {
        if (!testStarted || timeLeft <= 0) return;

        const timer = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    clearInterval(timer);
                    handleSubmit(); // Auto submit when time runs out
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [testStarted, timeLeft]);

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    const handleStartTest = async () => {
        try {
            setLoading(true);
            const res = await fetch(`${API_BASE}/api/public-assessment/token/${token}/start`, {
                method: 'POST',
            });
            const data = await res.json();

            if (!res.ok) {
                setError(data.error);
                return;
            }

            setTestStarted(true);
            setTimeLeft(config?.timeLimit ? config.timeLimit * 60 : 25 * 60);
        } catch (err) {
            setError('Failed to start assessment');
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyEmail = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        if (!verificationEmail) return;

        try {
            setVerifying(true);
            setError(null);
            const res = await fetch(`${API_BASE}/api/public-assessment/token/${token}/verify`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: verificationEmail }),
            });
            const data = await res.json();

            if (!res.ok) {
                setError(data.error);
                return;
            }

            setAssessment(data.assessment);
            setIsVerified(true);
        } catch (err) {
            setError('Verification failed');
        } finally {
            setVerifying(false);
        }
    };

    const handleAnswerSelect = (optionIndex: number) => {
        setAnswers(prev => ({
            ...prev,
            [currentQuestion.toString()]: optionIndex
        }));
    };

    const handleSubmit = async () => {
        if (submitting) return;

        // Confirm if not all questions answered
        const answeredCount = Object.keys(answers).length;
        const totalQuestions = assessment?.round1.questions.length || 0;

        if (answeredCount < totalQuestions) {
            if (!confirm(`You have only answered ${answeredCount}/${totalQuestions} questions. Submit anyway?`)) {
                return;
            }
        }

        try {
            setSubmitting(true);
            const res = await fetch(`${API_BASE}/api/public-assessment/token/${token}/submit`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ answers }),
            });
            const data = await res.json();

            if (!res.ok) {
                setError(data.error);
                return;
            }

            setResult(data.result);
        } catch (err) {
            setError('Failed to submit assessment');
        } finally {
            setSubmitting(false);
        }
    };

    // Loading state
    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
                <div className="text-center">
                    <Loader2 className="w-12 h-12 animate-spin text-blue-500 mx-auto mb-4" />
                    <p className="text-slate-400 font-medium">Loading assessment...</p>
                </div>
            </div>
        );
    }

    // Error state
    if (error) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
                <div className="bg-slate-800/50 backdrop-blur border border-red-500/20 rounded-2xl p-8 max-w-md w-full text-center">
                    <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                        <XCircle className="w-8 h-8 text-red-500" />
                    </div>
                    <h1 className="text-2xl font-bold text-white mb-2">Assessment Error</h1>
                    <p className="text-slate-400">{error}</p>
                </div>
            </div>
        );
    }

    // Result state
    if (result) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
                <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-2xl p-8 max-w-lg w-full text-center">
                    <div className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 ${result.passed ? 'bg-green-500/10' : 'bg-red-500/10'
                        }`}>
                        {result.passed ? (
                            <CheckCircle className="w-12 h-12 text-green-500" />
                        ) : (
                            <XCircle className="w-12 h-12 text-red-500" />
                        )}
                    </div>

                    <h1 className={`text-3xl font-bold mb-2 ${result.passed ? 'text-green-500' : 'text-red-500'}`}>
                        {result.passed ? 'Congratulations! 🎉' : 'Assessment Complete'}
                    </h1>

                    <p className="text-slate-400 mb-8">
                        {result.passed
                            ? 'You have successfully passed the assessment!'
                            : 'Unfortunately, you did not meet the passing criteria.'}
                    </p>

                    <div className="bg-slate-900/50 rounded-xl p-6 mb-6">
                        <div className="text-6xl font-black mb-2" style={{
                            color: result.passed ? '#22c55e' : '#ef4444'
                        }}>
                            {result.percentage}%
                        </div>
                        <p className="text-slate-500 text-sm">
                            {result.score} of {result.total} correct • Pass: {result.passPercentage}%
                        </p>
                    </div>

                    <p className="text-slate-500 text-sm">
                        {result.passed
                            ? 'Our team will reach out to you shortly for the next steps.'
                            : 'Thank you for taking the time to complete this assessment.'}
                    </p>
                </div>
            </div>
        );
    }

    // Email Verification State
    if (!isVerified && assessment) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
                <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-2xl p-8 max-w-md w-full">
                    <div className="text-center mb-8">
                        <div className="w-16 h-16 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Clock className="w-8 h-8 text-blue-500" />
                        </div>
                        <h1 className="text-2xl font-bold text-white mb-2">Verify Your Access</h1>
                        <p className="text-slate-400">Please enter the email address where you received the assessment link.</p>
                    </div>

                    <form onSubmit={handleVerifyEmail} className="space-y-6">
                        <div>
                            <label htmlFor="email" className="block text-sm font-medium text-slate-400 mb-2">
                                Email Address
                            </label>
                            <input
                                id="email"
                                type="email"
                                required
                                value={verificationEmail}
                                onChange={(e) => setVerificationEmail(e.target.value)}
                                placeholder="Enter your email"
                                className="w-full bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-sans"
                            />
                        </div>

                        {error && (
                            <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 flex items-start gap-3">
                                <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                                <p className="text-red-500 text-sm">{error}</p>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={verifying || !verificationEmail}
                            className="w-full py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-bold shadow-lg shadow-blue-600/25 hover:shadow-blue-600/40 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                            {verifying ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                                <>
                                    Verify Email
                                    <ArrowRight className="w-5 h-5" />
                                </>
                            )}
                        </button>
                    </form>

                    <div className="mt-8 pt-8 border-t border-slate-700/50 text-center">
                        <p className="text-xs text-slate-500 uppercase tracking-[0.2em] font-black">
                            Powered by SAHROS
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    // Welcome/Start state
    if (!testStarted && assessment) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
                <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-2xl p-8 max-w-lg w-full">
                    {/* Company Logo */}
                    {assessment.company?.logo && (
                        <img
                            src={assessment.company.logo}
                            alt={assessment.company.name}
                            className="h-12 mx-auto mb-6 object-contain"
                        />
                    )}

                    <h1 className="text-3xl font-bold text-white text-center mb-2">
                        AI Assessment
                    </h1>
                    <p className="text-slate-400 text-center mb-8">
                        {assessment.job?.title} at {assessment.company?.name}
                    </p>

                    {/* Candidate Info */}
                    <div className="bg-slate-900/50 rounded-xl p-4 mb-6">
                        <p className="text-sm text-slate-500 mb-1">Welcome,</p>
                        <p className="text-lg font-bold text-white">{assessment.candidate?.name}</p>
                        <p className="text-sm text-slate-400">{assessment.candidate?.email}</p>
                    </div>

                    {/* Assessment Details */}
                    <div className="space-y-3 mb-8">
                        <div className="flex justify-between items-center py-3 border-b border-slate-700/50">
                            <span className="text-slate-400">Questions</span>
                            <span className="text-white font-bold">{assessment.round1.totalQuestions} MCQs</span>
                        </div>
                        <div className="flex justify-between items-center py-3 border-b border-slate-700/50">
                            <span className="text-slate-400">Time Limit</span>
                            <span className="text-white font-bold">{config?.timeLimit || 25} Minutes</span>
                        </div>
                        <div className="flex justify-between items-center py-3 border-b border-slate-700/50">
                            <span className="text-slate-400">Pass Percentage</span>
                            <span className="text-white font-bold">{config?.passPercentage || 60}%</span>
                        </div>
                    </div>

                    {/* Instructions */}
                    <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4 mb-8">
                        <div className="flex items-start gap-3">
                            <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                            <div>
                                <p className="text-yellow-500 font-semibold text-sm mb-1">Important Instructions</p>
                                <ul className="text-yellow-500/80 text-xs space-y-1">
                                    <li>• The timer starts once you click Start</li>
                                    <li>• You cannot pause or restart the test</li>
                                    <li>• Ensure stable internet connection</li>
                                    <li>• Test auto-submits when time runs out</li>
                                </ul>
                            </div>
                        </div>
                    </div>

                    {/* Start Button */}
                    <button
                        onClick={handleStartTest}
                        disabled={loading}
                        className="w-full py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-bold text-lg shadow-lg shadow-blue-600/25 hover:shadow-blue-600/40 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                        {loading ? (
                            <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                            <>
                                🚀 Start Assessment
                                <ArrowRight className="w-5 h-5" />
                            </>
                        )}
                    </button>
                </div>
            </div>
        );
    }

    // Test in progress
    if (testStarted && assessment) {
        const questions = assessment.round1.questions;
        const currentQ = questions[currentQuestion];
        const answeredCount = Object.keys(answers).length;

        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
                {/* Header */}
                <div className="fixed top-0 left-0 right-0 bg-slate-900/95 backdrop-blur border-b border-slate-700/50 z-50">
                    <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
                        <div>
                            <p className="text-sm text-slate-400 font-medium">{assessment.job?.title}</p>
                            <p className="text-xs text-slate-500">{assessment.company?.name}</p>
                        </div>

                        {/* Timer */}
                        <div className={`flex items-center gap-2 px-4 py-2 rounded-xl font-mono text-lg font-bold ${timeLeft <= 60 ? 'bg-red-500/20 text-red-500' :
                            timeLeft <= 300 ? 'bg-yellow-500/20 text-yellow-500' :
                                'bg-blue-500/20 text-blue-500'
                            }`}>
                            <Clock className="w-5 h-5" />
                            {formatTime(timeLeft)}
                        </div>
                    </div>

                    {/* Progress bar */}
                    <div className="h-1 bg-slate-800">
                        <div
                            className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-300"
                            style={{ width: `${(answeredCount / questions.length) * 100}%` }}
                        />
                    </div>
                </div>

                {/* Question Content */}
                <div className="pt-28 pb-32 px-4 max-w-3xl mx-auto">
                    {/* Question Number */}
                    <div className="flex items-center justify-between mb-6">
                        <span className="text-sm font-bold text-slate-400">
                            Question {currentQuestion + 1} of {questions.length}
                        </span>
                        <span className="text-xs px-3 py-1 rounded-full bg-slate-800 text-slate-400">
                            {currentQ.difficulty.toUpperCase()}
                        </span>
                    </div>

                    {/* Question Text */}
                    <h2 className="text-2xl font-bold text-white mb-8 leading-relaxed">
                        {currentQ.question}
                    </h2>

                    {/* Options */}
                    <div className="space-y-4">
                        {currentQ.options.map((option, index) => (
                            <button
                                key={index}
                                onClick={() => handleAnswerSelect(index)}
                                className={`w-full p-5 rounded-xl text-left transition-all border-2 ${answers[currentQuestion.toString()] === index
                                    ? 'bg-blue-600/20 border-blue-500 text-white'
                                    : 'bg-slate-800/50 border-slate-700/50 text-slate-300 hover:border-slate-600'
                                    }`}
                            >
                                <div className="flex items-center gap-4">
                                    <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold ${answers[currentQuestion.toString()] === index
                                        ? 'bg-blue-500 text-white'
                                        : 'bg-slate-700 text-slate-400'
                                        }`}>
                                        {String.fromCharCode(65 + index)}
                                    </span>
                                    <span className="flex-1">{option}</span>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Footer Navigation */}
                <div className="fixed bottom-0 left-0 right-0 bg-slate-900/95 backdrop-blur border-t border-slate-700/50">
                    <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
                        <button
                            onClick={() => setCurrentQuestion(prev => Math.max(0, prev - 1))}
                            disabled={currentQuestion === 0}
                            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-800 text-slate-300 disabled:opacity-30 hover:bg-slate-700 transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            Previous
                        </button>

                        <div className="flex items-center gap-2">
                            {questions.map((_, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => setCurrentQuestion(idx)}
                                    className={`w-3 h-3 rounded-full transition-all ${idx === currentQuestion
                                        ? 'bg-blue-500 scale-125'
                                        : answers[idx.toString()] !== undefined
                                            ? 'bg-green-500'
                                            : 'bg-slate-700'
                                        }`}
                                />
                            ))}
                        </div>

                        {currentQuestion === questions.length - 1 ? (
                            <button
                                onClick={handleSubmit}
                                disabled={submitting}
                                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-green-600 to-emerald-600 text-white font-bold shadow-lg shadow-green-600/25 hover:shadow-green-600/40 transition-all disabled:opacity-50"
                            >
                                {submitting ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    <>
                                        Submit
                                        <Send className="w-4 h-4" />
                                    </>
                                )}
                            </button>
                        ) : (
                            <button
                                onClick={() => setCurrentQuestion(prev => Math.min(questions.length - 1, prev + 1))}
                                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 transition-colors"
                            >
                                Next
                                <ArrowRight className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    return null;
}
