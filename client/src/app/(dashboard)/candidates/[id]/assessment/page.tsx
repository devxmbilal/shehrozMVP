'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { assessmentApi, candidatesApi } from '@/lib/api';
import {
    ClipboardCheck, Clock, CheckCircle, XCircle,
    AlertCircle, ArrowLeft, User, FileText
} from 'lucide-react';

interface MCQ {
    question: string;
    options: string[];
    correctAnswer: number;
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
    attempts?: number;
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

export default function AssessmentResultsPage() {
    const params = useParams();
    const router = useRouter();
    const [assessment, setAssessment] = useState<AssessmentData | null>(null);
    const [loading, setLoading] = useState(true);
    const [config, setConfig] = useState({ round1PassPercentage: 60, round2PassPercentage: 70 });
    const [viewRound, setViewRound] = useState<1 | 2 | null>(null);

    useEffect(() => {
        fetchAssessment();
    }, [params.id]);

    const fetchAssessment = async () => {
        try {
            setLoading(true);
            const res = await assessmentApi.getByCandidate(params.id as string);
            setAssessment(res.data.assessment);
            setConfig(res.data.config);
        } catch (error) {
            console.error('Failed to fetch assessment:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleOverride = async (round: 'round1' | 'round2') => {
        if (!assessment) return;
        try {
            await assessmentApi.override(assessment._id, round);
            await fetchAssessment();
        } catch (error) {
            console.error('Override failed:', error);
        }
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
                <AlertCircle className="w-16 h-16 mx-auto mb-6 text-yellow-500" />
                <h3 className="text-xl font-black">No Assessment Found</h3>
                <p className="opacity-40 mt-2 mb-6">This candidate doesn't have an active assessment yet.</p>
                <p className="text-sm opacity-60">Click "Initialize Protocol" on the candidate page to start an assessment.</p>
            </div>
        );
    }

    // View detailed Q&A for a round
    if (viewRound) {
        const roundData = viewRound === 1 ? assessment.round1 : assessment.round2;
        const answersObj = typeof roundData.answers === 'object'
            ? (roundData.answers instanceof Map ? Object.fromEntries(roundData.answers) : roundData.answers)
            : {};

        return (
            <div className="max-w-4xl mx-auto animate-fadeIn">
                <button
                    onClick={() => setViewRound(null)}
                    className="flex items-center gap-2 opacity-60 hover:opacity-100 mb-6 text-sm font-bold"
                >
                    <ArrowLeft className="w-4 h-4" /> Back to Overview
                </button>

                <div className="card p-8">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h1 className="text-2xl font-black" style={{ color: 'var(--text)' }}>
                                Round {viewRound} Results
                            </h1>
                            <p className="opacity-40 text-sm">{assessment.candidate?.name} • {assessment.job?.title}</p>
                        </div>
                        <div className="text-right">
                            <p className={`text-3xl font-black ${roundData.passed ? 'text-green-600' : 'text-red-600'}`}>
                                {roundData.percentage}%
                            </p>
                            <p className="text-xs opacity-40">{roundData.score}/{roundData.totalQuestions} correct</p>
                        </div>
                    </div>

                    <div className="space-y-6">
                        {roundData.questions?.map((q, index) => {
                            const userAnswer = answersObj[index.toString()];
                            const isCorrect = userAnswer === q.correctAnswer;

                            return (
                                <div
                                    key={index}
                                    className={`p-6 rounded-xl border-2 ${isCorrect
                                        ? 'border-green-500/20 bg-green-500/5'
                                        : 'border-red-500/20 bg-red-500/5'
                                        }`}
                                >
                                    <div className="flex items-start gap-4 mb-4">
                                        <span className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-sm ${isCorrect ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
                                            }`}>
                                            {index + 1}
                                        </span>
                                        <h3 className="font-bold flex-1" style={{ color: 'var(--text)' }}>
                                            {q.question}
                                        </h3>
                                        {isCorrect ? (
                                            <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0" />
                                        ) : (
                                            <XCircle className="w-6 h-6 text-red-600 flex-shrink-0" />
                                        )}
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 ml-12">
                                        {q.options.map((option, optIdx) => {
                                            const isUserAnswer = userAnswer === optIdx;
                                            const isCorrectAnswer = q.correctAnswer === optIdx;

                                            return (
                                                <div
                                                    key={optIdx}
                                                    className={`p-3 rounded-lg border-2 flex items-center gap-2 ${isCorrectAnswer
                                                        ? 'border-green-500 bg-green-500/10'
                                                        : isUserAnswer
                                                            ? 'border-red-500 bg-red-500/10'
                                                            : 'border-slate-500/10'
                                                        }`}
                                                >
                                                    <span className={`w-6 h-6 rounded flex items-center justify-center text-xs font-black ${isCorrectAnswer
                                                        ? 'bg-green-600 text-white'
                                                        : isUserAnswer
                                                            ? 'bg-red-600 text-white'
                                                            : 'bg-slate-500/10'
                                                        }`}>
                                                        {String.fromCharCode(65 + optIdx)}
                                                    </span>
                                                    <span className={`text-sm ${isCorrectAnswer ? 'font-bold text-green-600' : ''}`}>
                                                        {option}
                                                    </span>
                                                    {isCorrectAnswer && (
                                                        <CheckCircle className="w-4 h-4 text-green-600 ml-auto" />
                                                    )}
                                                    {isUserAnswer && !isCorrectAnswer && (
                                                        <span className="text-[9px] font-black text-red-600 ml-auto">SELECTED</span>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {userAnswer === undefined && (
                                        <p className="ml-12 mt-3 text-xs font-bold text-yellow-600">
                                            ⚠️ Not answered
                                        </p>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        );
    }

    // Main Overview
    return (
        <div className="max-w-3xl mx-auto animate-fadeIn">
            <button onClick={() => router.back()} className="flex items-center gap-2 opacity-60 hover:opacity-100 mb-6 text-sm font-bold">
                <ArrowLeft className="w-4 h-4" /> Back to Candidate
            </button>

            <div className="card p-8">
                {/* Header */}
                <div className="flex items-center gap-4 mb-8 pb-6 border-b border-slate-500/10">
                    <div className="w-14 h-14 rounded-2xl bg-blue-600/10 flex items-center justify-center text-blue-600">
                        <User className="w-7 h-7" />
                    </div>
                    <div className="flex-1">
                        <h1 className="text-2xl font-black" style={{ color: 'var(--text)' }}>
                            {assessment.candidate?.name}
                        </h1>
                        <p className="opacity-40 text-sm">{assessment.job?.title}</p>
                    </div>
                    <div className="text-right">
                        <span className={`px-4 py-2 rounded-xl text-xs font-black uppercase ${assessment.status.includes('COMPLETE') || assessment.status === 'COMPLETED'
                            ? 'bg-green-600/10 text-green-600'
                            : assessment.status.includes('FAILED') || assessment.status === 'REJECTED'
                                ? 'bg-red-600/10 text-red-600'
                                : 'bg-blue-600/10 text-blue-600'
                            }`}>
                            {assessment.status.replace(/_/g, ' ')}
                        </span>
                    </div>
                </div>

                {/* Round Status Cards */}
                <div className="space-y-4">
                    {/* AI Assessment - Single Round */}
                    <div className={`p-6 rounded-xl border-2 ${assessment.round1.passed || assessment.overrideRound1
                        ? 'border-green-500/30 bg-green-500/5'
                        : assessment.round1.completedAt
                            ? 'border-red-500/30 bg-red-500/5'
                            : 'border-yellow-500/30 bg-yellow-500/5'
                        }`}>
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                {assessment.round1.passed || assessment.overrideRound1 ? (
                                    <CheckCircle className="w-8 h-8 text-green-500" />
                                ) : assessment.round1.completedAt ? (
                                    <XCircle className="w-8 h-8 text-red-500" />
                                ) : (
                                    <Clock className="w-8 h-8 text-yellow-500" />
                                )}
                                <div>
                                    <h3 className="font-black text-lg">AI Assessment</h3>
                                    <p className="text-sm opacity-40">
                                        {assessment.round1.totalQuestions || 20} questions • Pass: {config.round1PassPercentage}%
                                    </p>
                                    {assessment.round1.attempts && (
                                        <span className="text-[10px] bg-slate-500/10 px-2 py-0.5 rounded font-black uppercase opacity-60">
                                            Attempts: {assessment.round1.attempts}/2
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="text-right flex items-center gap-4">
                                {assessment.round1.completedAt ? (
                                    <>
                                        <div>
                                            <p className={`text-2xl font-black ${assessment.round1.passed || assessment.overrideRound1 ? 'text-green-600' : 'text-red-600'}`}>
                                                {assessment.round1.percentage}%
                                            </p>
                                            {assessment.overrideRound1 && (
                                                <span className="text-[9px] bg-yellow-500/20 text-yellow-600 px-2 py-0.5 rounded font-black">OVERRIDE</span>
                                            )}
                                        </div>
                                        <button
                                            onClick={() => setViewRound(1)}
                                            className="btn btn-secondary text-xs py-2 px-4"
                                        >
                                            <FileText className="w-4 h-4 mr-2" />
                                            View Q&A
                                        </button>
                                        {!assessment.round1.passed && !assessment.overrideRound1 && (
                                            <button
                                                onClick={() => handleOverride('round1')}
                                                className="btn btn-primary text-xs py-2 px-4 bg-yellow-600"
                                            >
                                                Override
                                            </button>
                                        )}
                                    </>
                                ) : (
                                    <span className="text-sm font-bold text-yellow-600">Waiting for candidate...</span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Info Note */}
                <div className="mt-8 p-4 rounded-xl bg-blue-600/5 border border-blue-600/10">
                    <p className="text-xs text-blue-600 font-bold flex items-center gap-2">
                        <AlertCircle className="w-4 h-4" />
                        Assessment is taken by the candidate from their portal. Results will appear here after completion.
                    </p>
                </div>
            </div>
        </div>
    );
}
