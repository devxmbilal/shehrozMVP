'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { assessmentApi, candidatesApi } from '@/lib/api';
import {
    ClipboardCheck, Clock, CheckCircle, XCircle,
    ChevronRight, AlertCircle, Trophy, ArrowLeft
} from 'lucide-react';

interface MCQ {
    question: string;
    options: string[];
    correctAnswer?: number;
    difficulty: string;
}

interface RoundData {
    questions: MCQ[];
    answers: Record<string, number>;
    score: number;
    totalQuestions: number;
    percentage: number;
    passed: boolean;
    completedAt?: string;
    startedAt?: string;
}

interface AssessmentData {
    _id: string;
    candidate: { _id: string; name: string; email: string };
    job: { _id: string; title: string };
    status: string;
    round1: RoundData;
    round2: RoundData;
    round3: { scheduledAt?: string; passed: boolean; completedAt?: string };
    overrideRound1: boolean;
    overrideRound2: boolean;
}

export default function TakeAssessmentPage() {
    const params = useParams();
    const router = useRouter();
    const [assessment, setAssessment] = useState<AssessmentData | null>(null);
    const [loading, setLoading] = useState(true);
    const [currentRound, setCurrentRound] = useState<1 | 2 | null>(null);
    const [currentQuestion, setCurrentQuestion] = useState(0);
    const [answers, setAnswers] = useState<Record<string, number>>({});
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState<any>(null);
    const [config, setConfig] = useState({ round1PassPercentage: 60, round2PassPercentage: 70 });

    useEffect(() => {
        fetchAssessment();
    }, [params.id]);

    const fetchAssessment = async () => {
        try {
            setLoading(true);
            const res = await assessmentApi.getByCandidate(params.id as string);
            setAssessment(res.data.assessment);
            setConfig(res.data.config);

            // Determine current round
            if (!res.data.assessment.round1.completedAt) {
                setCurrentRound(1);
            } else if ((res.data.assessment.round1.passed || res.data.assessment.overrideRound1) &&
                !res.data.assessment.round2.completedAt) {
                setCurrentRound(2);
            }
        } catch (error) {
            console.error('Failed to fetch assessment:', error);
        } finally {
            setLoading(false);
        }
    };

    const startRound2 = async () => {
        if (!assessment) return;
        try {
            setLoading(true);
            await assessmentApi.startRound2(assessment._id);
            await fetchAssessment();
            setCurrentRound(2);
            setCurrentQuestion(0);
            setAnswers({});
        } catch (error) {
            console.error('Failed to start round 2:', error);
        } finally {
            setLoading(false);
        }
    };

    const selectAnswer = (optionIndex: number) => {
        setAnswers(prev => ({
            ...prev,
            [currentQuestion.toString()]: optionIndex
        }));
    };

    const nextQuestion = () => {
        const questions = currentRound === 1 ? assessment?.round1.questions : assessment?.round2.questions;
        if (questions && currentQuestion < questions.length - 1) {
            setCurrentQuestion(prev => prev + 1);
        }
    };

    const prevQuestion = () => {
        if (currentQuestion > 0) {
            setCurrentQuestion(prev => prev - 1);
        }
    };

    const submitAnswers = async () => {
        if (!assessment) return;
        try {
            setSubmitting(true);
            let res;
            if (currentRound === 1) {
                res = await assessmentApi.submitRound1(assessment._id, answers);
            } else {
                res = await assessmentApi.submitRound2(assessment._id, answers);
            }
            setResult(res.data.result);
            await fetchAssessment();
        } catch (error) {
            console.error('Failed to submit:', error);
        } finally {
            setSubmitting(false);
        }
    };

    // Timer and Anti-Copy Logic
    const [remainingTime, setRemainingTime] = useState<number | null>(null);

    useEffect(() => {
        if (!assessment || !currentRound || result) return;

        const roundData = currentRound === 1 ? assessment.round1 : assessment.round2;
        if (!roundData.startedAt) return;

        // Calculate expiresAt if available, else standard 15 mins
        const startTime = new Date(roundData.startedAt).getTime();
        const expiryTime = roundData.expiresAt
            ? new Date(roundData.expiresAt).getTime()
            : startTime + 15 * 60 * 1000;

        const interval = setInterval(() => {
            const now = Date.now();
            const diff = Math.max(0, Math.floor((expiryTime - now) / 1000));
            setRemainingTime(diff);

            if (diff === 0 && !submitting) {
                clearInterval(interval);
                handleAutoSubmit(); // Define separate function to avoid dependency loop
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [assessment, currentRound, result, submitting]);

    const handleAutoSubmit = async () => {
        if (!assessment || submitting) return;
        // submitAnswers(); // Can't call directly due to dependency, so duplicating or extracting logic
        // For simplicity, calling the submit endpoint directly here since state is available via closure
        // But better to trigger the existing function if possible or alert user.
        // Actually, let's just trigger submitAnswers.
        // To avoid dependency cycle in useEffect, we can use a ref or just call it.
        // Ideally extract submission logic.
        submitAnswers();
    };

    // Format time mm:ss
    const formatTime = (seconds: number) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    // Prevent Copy/Paste
    const protectContent = {
        onCopy: (e: any) => e.preventDefault(),
        onCut: (e: any) => e.preventDefault(),
        onPaste: (e: any) => e.preventDefault(),
        onContextMenu: (e: any) => e.preventDefault(),
        className: "max-w-4xl mx-auto animate-fadeIn select-none",
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    if (!assessment) {
        return (
            <div className="card text-center py-24">
                <AlertCircle className="w-16 h-16 mx-auto mb-6 text-red-500" />
                <h3 className="text-xl font-black">No Assessment Found</h3>
                <p className="opacity-40 mt-2">This candidate doesn't have an active assessment.</p>
            </div>
        );
    }

    // Show result after submission
    if (result) {
        return (
            <div className="max-w-2xl mx-auto animate-fadeIn">
                <div className="card text-center py-16">
                    {result.passed ? (
                        <>
                            <Trophy className="w-20 h-20 mx-auto mb-6 text-green-500" />
                            <h1 className="text-3xl font-black text-green-600 mb-4">
                                Congratulations!
                            </h1>
                            <p className="text-lg opacity-60">You passed Round {currentRound}!</p>
                        </>
                    ) : (
                        <>
                            <XCircle className="w-20 h-20 mx-auto mb-6 text-red-500" />
                            <h1 className="text-3xl font-black text-red-600 mb-4">
                                Better Luck Next Time
                            </h1>
                            <p className="text-lg opacity-60">You didn't pass Round {currentRound}</p>
                        </>
                    )}

                    <div className="mt-8 p-6 bg-slate-500/5 rounded-2xl inline-block">
                        <p className="text-5xl font-black" style={{ color: result.passed ? 'var(--success)' : 'var(--error)' }}>
                            {result.percentage}%
                        </p>
                        <p className="text-sm opacity-40 mt-2">
                            {result.score} / {result.totalQuestions} correct
                        </p>
                        <p className="text-xs opacity-30 mt-1">
                            Pass: {result.passPercentage}%
                        </p>
                    </div>

                    <div className="mt-8">
                        <button
                            onClick={() => { setResult(null); fetchAssessment(); }}
                            className="btn btn-primary"
                        >
                            Continue
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // Show status overview
    if (!currentRound || (currentRound === 2 && !assessment.round2.questions?.length)) {
        return (
            <div className="max-w-3xl mx-auto animate-fadeIn">
                <button onClick={() => router.back()} className="flex items-center gap-2 opacity-60 hover:opacity-100 mb-6">
                    <ArrowLeft className="w-4 h-4" /> Back
                </button>

                <div className="card p-8">
                    <h1 className="text-3xl font-black mb-2" style={{ color: 'var(--text)' }}>
                        Assessment Progress
                    </h1>
                    <p className="opacity-40 mb-8">
                        {assessment.job?.title || 'Position'} • {assessment.candidate?.name}
                    </p>

                    {/* Round Status Cards */}
                    <div className="space-y-4">
                        {/* Round 1 */}
                        <div className={`p-6 rounded-xl border-2 ${assessment.round1.passed || assessment.overrideRound1
                            ? 'border-green-500/30 bg-green-500/5'
                            : assessment.round1.completedAt
                                ? 'border-red-500/30 bg-red-500/5'
                                : 'border-blue-500/30 bg-blue-500/5'
                            }`}>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    {assessment.round1.passed || assessment.overrideRound1 ? (
                                        <CheckCircle className="w-8 h-8 text-green-500" />
                                    ) : assessment.round1.completedAt ? (
                                        <XCircle className="w-8 h-8 text-red-500" />
                                    ) : (
                                        <Clock className="w-8 h-8 text-blue-500" />
                                    )}
                                    <div>
                                        <h3 className="font-black text-lg">Round 1 - Easy MCQs</h3>
                                        <p className="text-sm opacity-40">
                                            {assessment.round1.totalQuestions || 10} questions • Pass: {config.round1PassPercentage}%
                                        </p>
                                        <div className="flex items-center gap-2 mt-2">
                                            {assessment.round1.attempts > 0 && (
                                                <span className="text-[10px] bg-slate-500/10 px-2 py-0.5 rounded font-black uppercase opacity-60">
                                                    Attempt: {assessment.round1.attempts || 1}/2
                                                </span>
                                            )}
                                            {assessment.round1.completedAt && !assessment.round1.passed && assessment.round1.attempts < 2 && (
                                                <span className="text-[10px] text-blue-500 font-bold uppercase">retry available</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                {assessment.round1.completedAt ? (
                                    <div className="text-right">
                                        <p className={`text-2xl font-black ${assessment.round1.passed || assessment.overrideRound1 ? 'text-green-600' : 'text-red-600'}`}>
                                            {assessment.round1.percentage}%
                                        </p>
                                        {assessment.overrideRound1 && (
                                            <span className="text-[9px] bg-yellow-500/20 text-yellow-500 px-2 py-0.5 rounded font-black">OVERRIDE</span>
                                        )}
                                        {!assessment.round1.passed && assessment.round1.attempts < 2 && (
                                            <button
                                                onClick={() => setCurrentRound(1)} // This will trigger fetch/start logic again if wired
                                                className="btn btn-primary text-xs mt-2 py-1 px-3"
                                            >
                                                Retry Test
                                            </button>
                                        )}
                                    </div>
                                ) : (
                                    <button
                                        onClick={() => setCurrentRound(1)}
                                        className="btn btn-primary"
                                    >
                                        Start Test
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Round 2 */}
                        <div className={`p-6 rounded-xl border-2 ${assessment.round2.passed || assessment.overrideRound2
                            ? 'border-green-500/30 bg-green-500/5'
                            : assessment.round2.completedAt
                                ? 'border-red-500/30 bg-red-500/5'
                                : (assessment.round1.passed || assessment.overrideRound1)
                                    ? 'border-indigo-500/30 bg-indigo-500/5'
                                    : 'border-slate-500/20 bg-slate-500/5 opacity-50'
                            }`}>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    {assessment.round2.passed || assessment.overrideRound2 ? (
                                        <CheckCircle className="w-8 h-8 text-green-500" />
                                    ) : assessment.round2.completedAt ? (
                                        <XCircle className="w-8 h-8 text-red-500" />
                                    ) : (
                                        <Clock className="w-8 h-8 text-indigo-500" />
                                    )}
                                    <div>
                                        <h3 className="font-black text-lg">Round 2 - Hard MCQs</h3>
                                        <p className="text-sm opacity-40">
                                            {assessment.round2.totalQuestions || 10} questions • Pass: {config.round2PassPercentage}%
                                        </p>
                                    </div>
                                </div>
                                {assessment.round2.completedAt ? (
                                    <div className="text-right">
                                        <p className={`text-2xl font-black ${assessment.round2.passed || assessment.overrideRound2 ? 'text-green-600' : 'text-red-600'}`}>
                                            {assessment.round2.percentage}%
                                        </p>
                                        {assessment.overrideRound2 && (
                                            <span className="text-[9px] bg-yellow-500/20 text-yellow-500 px-2 py-0.5 rounded font-black">OVERRIDE</span>
                                        )}
                                    </div>
                                ) : (assessment.round1.passed || assessment.overrideRound1) && !assessment.round2.questions?.length ? (
                                    <button
                                        onClick={startRound2}
                                        className="btn btn-primary bg-indigo-600"
                                    >
                                        Start Round 2
                                    </button>
                                ) : null}
                            </div>
                        </div>

                        {/* Round 3 */}
                        <div className={`p-6 rounded-xl border-2 ${assessment.round3.passed
                            ? 'border-green-500/30 bg-green-500/5'
                            : assessment.round3.completedAt
                                ? 'border-red-500/30 bg-red-500/5'
                                : (assessment.round2.passed || assessment.overrideRound2)
                                    ? 'border-purple-500/30 bg-purple-500/5'
                                    : 'border-slate-500/20 bg-slate-500/5 opacity-50'
                            }`}>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    {assessment.round3.passed ? (
                                        <Trophy className="w-8 h-8 text-green-500" />
                                    ) : (
                                        <Clock className="w-8 h-8 text-purple-500" />
                                    )}
                                    <div>
                                        <h3 className="font-black text-lg">Round 3 - Physical Interview</h3>
                                        <p className="text-sm opacity-40">
                                            Conducted by HR • In-person/Video
                                        </p>
                                    </div>
                                </div>
                                {assessment.round3.scheduledAt && !assessment.round3.completedAt && (
                                    <div className="text-right">
                                        <p className="text-sm font-bold text-purple-600">Scheduled</p>
                                        <p className="text-xs opacity-40">
                                            {new Date(assessment.round3.scheduledAt).toLocaleDateString()}
                                        </p>
                                    </div>
                                )}
                                {assessment.round3.completedAt && (
                                    <p className={`text-lg font-black ${assessment.round3.passed ? 'text-green-600' : 'text-red-600'}`}>
                                        {assessment.round3.passed ? 'PASSED' : 'FAILED'}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Show test interface
    const questions = currentRound === 1 ? assessment.round1.questions : assessment.round2.questions;
    const currentQ = questions[currentQuestion];
    const roundAttempts = currentRound === 1 ? assessment.round1.attempts : 1; // Round 2 usually 1 or track separates

    return (
        <div {...protectContent}>
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <div className="flex items-center gap-3">
                        <h1 className="text-2xl font-black" style={{ color: 'var(--text)' }}>
                            Round {currentRound}: {currentRound === 1 ? 'Easy' : 'Hard'} MCQs
                        </h1>
                        <span className="text-xs font-black bg-blue-500/10 text-blue-600 px-2 py-0.5 rounded uppercase">
                            Attempt {roundAttempts || 1}/2
                        </span>
                    </div>
                    <p className="opacity-40 text-sm">{assessment.job?.title}</p>
                </div>
                <div className="text-right">
                    <div className={`text-2xl font-black mb-1 ${remainingTime && remainingTime < 60 ? 'text-red-500 animate-pulse' : 'text-slate-400'}`}>
                        {remainingTime !== null ? formatTime(remainingTime) : '--:--'}
                    </div>
                    <span className="text-sm font-bold opacity-40">
                        {currentQuestion + 1}/{questions.length}
                    </span>
                </div>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-slate-500/10 h-2 rounded-full mb-8">
                <div
                    className="bg-blue-600 h-2 rounded-full transition-all"
                    style={{ width: `${((currentQuestion + 1) / questions.length) * 100}%` }}
                />
            </div>

            {/* Question Card */}
            <div className="card p-8 mb-8">
                <div className="flex items-start gap-4 mb-8">
                    <span className="text-2xl font-black text-blue-600 min-w-[40px]">
                        Q{currentQuestion + 1}
                    </span>
                    <h2 className="text-xl font-bold" style={{ color: 'var(--text)' }}>
                        {currentQ.question}
                    </h2>
                </div>

                {/* Options */}
                <div className="space-y-4">
                    {currentQ.options.map((option, index) => (
                        <button
                            key={index}
                            onClick={() => selectAnswer(index)}
                            className={`w-full p-5 rounded-xl text-left flex items-center gap-4 transition-all border-2 ${answers[currentQuestion.toString()] === index
                                ? 'border-blue-600 bg-blue-600/10'
                                : 'border-slate-500/10 hover:border-slate-500/30'
                                }`}
                        >
                            <span className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-sm ${answers[currentQuestion.toString()] === index
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-500/10'
                                }`}>
                                {String.fromCharCode(65 + index)}
                            </span>
                            <span className="font-medium">{option}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between">
                <button
                    onClick={prevQuestion}
                    disabled={currentQuestion === 0}
                    className="btn btn-secondary disabled:opacity-30"
                >
                    Previous
                </button>

                {/* Question Pills */}
                <div className="flex gap-1 flex-wrap justify-center max-w-lg">
                    {questions.map((_, i) => (
                        <button
                            key={i}
                            onClick={() => setCurrentQuestion(i)}
                            className={`w-8 h-8 rounded-full text-xs font-bold transition-all ${i === currentQuestion
                                ? 'bg-blue-600 text-white'
                                : answers[i.toString()] !== undefined
                                    ? 'bg-green-500/20 text-green-600'
                                    : 'bg-slate-500/10'
                                }`}
                        >
                            {i + 1}
                        </button>
                    ))}
                </div>

                {currentQuestion === questions.length - 1 ? (
                    <button
                        onClick={() => submitAnswers()}
                        disabled={submitting || Object.keys(answers).length < questions.length}
                        className="btn btn-primary disabled:opacity-50"
                    >
                        {submitting ? 'Submitting...' : 'Submit Answers'}
                    </button>
                ) : (
                    <button
                        onClick={nextQuestion}
                        className="btn btn-primary flex items-center gap-2"
                    >
                        Next <ChevronRight className="w-4 h-4" />
                    </button>
                )}
            </div>

            {/* Answered Count */}
            <div className="text-center mt-6 opacity-40 text-sm">
                Answered: {Object.keys(answers).length} / {questions.length}
            </div>
        </div>
    );
}
