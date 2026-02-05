'use client';

import React from 'react';
import {
    Bot,
    User,
    Clock,
    PlayCircle,
    CheckCircle2,
    XCircle,
    ArrowRight,
    FileText,
    BarChart3,
    Loader2
} from 'lucide-react';
import { Candidate } from '@/types';

interface CandidateInterviewStatusProps {
    candidate: Candidate;
    onMoveToManual?: (candidateId: string) => void;
    onViewResults?: (candidateId: string) => void;
    isLoading?: boolean;
}

type InterviewStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'NOT_STARTED';

const getInterviewStatus = (candidate: Candidate): InterviewStatus => {
    // Check if candidate has interview data
    const assessment = (candidate as any).assessment;

    if (!assessment) return 'NOT_STARTED';

    if (assessment.status === 'COMPLETED') return 'COMPLETED';
    if (assessment.status === 'ROUND1_IN_PROGRESS' || assessment.status === 'ROUND2_IN_PROGRESS') return 'IN_PROGRESS';
    if (assessment.status === 'ROUND1_PENDING' || assessment.status === 'ROUND2_PENDING') return 'PENDING';

    return 'PENDING';
};

const statusConfig = {
    NOT_STARTED: {
        label: 'Not Started',
        icon: Clock,
        color: 'text-slate-400',
        bgColor: 'bg-slate-500/10',
        borderColor: 'border-slate-500/20'
    },
    PENDING: {
        label: 'Pending',
        icon: Clock,
        color: 'text-yellow-500',
        bgColor: 'bg-yellow-500/10',
        borderColor: 'border-yellow-500/20'
    },
    IN_PROGRESS: {
        label: 'In Progress',
        icon: PlayCircle,
        color: 'text-blue-500',
        bgColor: 'bg-blue-500/10',
        borderColor: 'border-blue-500/20'
    },
    COMPLETED: {
        label: 'Completed',
        icon: CheckCircle2,
        color: 'text-green-500',
        bgColor: 'bg-green-500/10',
        borderColor: 'border-green-500/20'
    }
};

export default function CandidateInterviewStatus({
    candidate,
    onMoveToManual,
    onViewResults,
    isLoading = false
}: CandidateInterviewStatusProps) {
    const status = getInterviewStatus(candidate);
    const config = statusConfig[status];
    const StatusIcon = config.icon;

    const assessment = (candidate as any).assessment;
    const isAIInterview = candidate.stage === 'AI_INTERVIEW';
    const isManualInterview = candidate.stage === 'MANUAL_INTERVIEW';

    // Get scores if available
    const round1Score = assessment?.round1?.percentage;
    const round2Score = assessment?.round2?.percentage;
    const overallScore = assessment?.overallScore;

    return (
        <div className={`p-6 rounded-2xl border ${config.borderColor} ${config.bgColor}`}>
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl ${config.bgColor} flex items-center justify-center`}>
                        {isAIInterview ? (
                            <Bot className={`w-5 h-5 ${config.color}`} />
                        ) : (
                            <User className={`w-5 h-5 ${config.color}`} />
                        )}
                    </div>
                    <div>
                        <p className="font-black text-sm uppercase tracking-tight">
                            {isAIInterview ? 'AI Interview' : 'Manual Interview'}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                            <StatusIcon className={`w-3 h-3 ${config.color}`} />
                            <span className={`text-[10px] font-bold uppercase tracking-widest ${config.color}`}>
                                {config.label}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Overall Score Badge */}
                {overallScore !== undefined && (
                    <div className={`px-4 py-2 rounded-xl ${overallScore >= 70 ? 'bg-green-600/20 text-green-500' :
                            overallScore >= 50 ? 'bg-yellow-600/20 text-yellow-500' :
                                'bg-red-600/20 text-red-500'
                        }`}>
                        <span className="text-xl font-black">{overallScore}%</span>
                    </div>
                )}
            </div>

            {/* Round Scores (for AI Interview) */}
            {isAIInterview && (round1Score !== undefined || round2Score !== undefined) && (
                <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="p-4 rounded-xl bg-slate-500/5 border border-slate-500/10">
                        <p className="text-[9px] font-black uppercase tracking-widest opacity-40 mb-2">Round 1 (MCQ)</p>
                        <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 opacity-40" />
                            <span className={`text-lg font-black ${round1Score !== undefined
                                    ? (round1Score >= 60 ? 'text-green-500' : 'text-red-500')
                                    : 'opacity-30'
                                }`}>
                                {round1Score !== undefined ? `${round1Score}%` : '--'}
                            </span>
                        </div>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-500/5 border border-slate-500/10">
                        <p className="text-[9px] font-black uppercase tracking-widest opacity-40 mb-2">Round 2 (Advanced)</p>
                        <div className="flex items-center gap-2">
                            <BarChart3 className="w-4 h-4 opacity-40" />
                            <span className={`text-lg font-black ${round2Score !== undefined
                                    ? (round2Score >= 70 ? 'text-green-500' : 'text-red-500')
                                    : 'opacity-30'
                                }`}>
                                {round2Score !== undefined ? `${round2Score}%` : '--'}
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3">
                {/* View Results Button */}
                {status === 'COMPLETED' && onViewResults && (
                    <button
                        onClick={() => onViewResults(candidate._id)}
                        disabled={isLoading}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-blue-600/10 text-blue-600 border border-blue-600/20 text-[10px] font-black uppercase tracking-widest hover:bg-blue-600/20 transition-all disabled:opacity-50"
                    >
                        <FileText className="w-4 h-4" />
                        View Full Results
                    </button>
                )}

                {/* Move to Manual Interview Button */}
                {isAIInterview && status === 'COMPLETED' && onMoveToManual && (
                    <button
                        onClick={() => onMoveToManual(candidate._id)}
                        disabled={isLoading}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-all disabled:opacity-50"
                    >
                        {isLoading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <>
                                <ArrowRight className="w-4 h-4" />
                                Move to Manual
                            </>
                        )}
                    </button>
                )}

                {/* In Progress indicator */}
                {status === 'IN_PROGRESS' && (
                    <div className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-blue-600/10 border border-blue-600/20 text-blue-600">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span className="text-[10px] font-black uppercase tracking-widest">
                            Interview in Progress...
                        </span>
                    </div>
                )}

                {/* Not Started */}
                {status === 'NOT_STARTED' && (
                    <div className="flex-1 text-center py-3 text-[10px] font-bold uppercase tracking-widest opacity-40">
                        Awaiting interview start
                    </div>
                )}
            </div>
        </div>
    );
}
