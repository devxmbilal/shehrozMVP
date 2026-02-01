'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ClipboardCheck, Calendar, Clock, Building2, Play, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

interface Assessment {
    _id: string;
    status: string;
    round1: {
        passed?: boolean;
        percentage?: number;
        completedAt?: string;
    };
    round2?: {
        passed?: boolean;
        percentage?: number;
        completedAt?: string;
    };
    job: {
        _id: string;
        title: string;
    };
    candidate: {
        name: string;
        job: {
            title: string;
        };
    };
    createdAt: string;
}

export default function MyInterviewsPage() {
    const [assessments, setAssessments] = useState<Assessment[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAssessments = async () => {
            try {
                const token = localStorage.getItem('candidateToken');
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/candidate/assessments`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                const data = await res.json();
                setAssessments(data.assessments || []);
            } catch (error) {
                console.error('Failed to fetch assessments:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchAssessments();
    }, []);

    const getStatusInfo = (assessment: Assessment) => {
        const { status } = assessment;

        if (status === 'ROUND1_IN_PROGRESS') {
            return {
                label: 'Round 1 Pending',
                color: 'text-yellow-600 bg-yellow-600/10 border-yellow-600/20',
                canStart: true,
            };
        }
        if (status === 'ROUND1_COMPLETE') {
            return {
                label: 'Round 1 Passed',
                color: 'text-green-600 bg-green-600/10 border-green-600/20',
                canStart: false,
            };
        }
        if (status === 'ROUND1_FAILED') {
            return {
                label: 'Round 1 Failed',
                color: 'text-red-600 bg-red-600/10 border-red-600/20',
                canStart: false,
            };
        }
        if (status === 'ROUND2_IN_PROGRESS') {
            return {
                label: 'Round 2 Pending',
                color: 'text-blue-600 bg-blue-600/10 border-blue-600/20',
                canStart: true,
            };
        }
        if (status === 'ROUND2_COMPLETE') {
            return {
                label: 'Round 2 Passed',
                color: 'text-green-600 bg-green-600/10 border-green-600/20',
                canStart: false,
            };
        }
        if (status === 'ROUND2_FAILED') {
            return {
                label: 'Round 2 Failed',
                color: 'text-red-600 bg-red-600/10 border-red-600/20',
                canStart: false,
            };
        }
        if (status === 'COMPLETED') {
            return {
                label: 'Completed',
                color: 'text-green-600 bg-green-600/10 border-green-600/20',
                canStart: false,
            };
        }

        return {
            label: status,
            color: 'text-slate-500 bg-slate-500/10 border-slate-500/20',
            canStart: false,
        };
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="animate-fadeIn max-w-4xl mx-auto">
            {/* Header */}
            <div className="mb-12">
                <h1 className="text-5xl font-black uppercase tracking-tighter" style={{ color: 'var(--text)' }}>
                    My <span className="text-purple-600">Interviews</span>
                </h1>
                <p className="opacity-40 mt-2 font-black uppercase text-[10px] tracking-[0.3em]">Complete your assessments to proceed</p>
            </div>

            {assessments.length === 0 ? (
                <div className="card shadow-xl p-16 text-center border-none bg-slate-500/[0.02]">
                    <ClipboardCheck className="w-16 h-16 mx-auto mb-6 opacity-20" />
                    <p className="opacity-30 font-black uppercase text-[10px] tracking-widest italic mb-4">No assessments scheduled</p>
                    <p className="text-sm opacity-40 max-w-md mx-auto">
                        Assessments will appear here once your applications progress to the interview stage.
                    </p>
                </div>
            ) : (
                <div className="space-y-6">
                    {assessments.map((assessment) => {
                        const statusInfo = getStatusInfo(assessment);

                        return (
                            <div
                                key={assessment._id}
                                className="card shadow-xl p-8 border-none bg-slate-500/[0.02] relative overflow-hidden"
                            >
                                {statusInfo.canStart && (
                                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-yellow-600 to-orange-600"></div>
                                )}
                                {assessment.round1?.passed && (
                                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-green-600 to-emerald-600"></div>
                                )}

                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                                    <div className="flex items-start gap-4">
                                        <div className="w-14 h-14 rounded-2xl bg-purple-600/10 flex items-center justify-center text-purple-600 flex-shrink-0">
                                            <ClipboardCheck className="w-7 h-7" />
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-1">Assessment</p>
                                            <h3 className="text-xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>
                                                {assessment.job?.title || assessment.candidate?.job?.title || 'Interview'}
                                            </h3>

                                            <div className="flex items-center gap-4 mt-3 text-[10px] font-bold opacity-60">
                                                <span className="flex items-center gap-1.5">
                                                    <Calendar className="w-3 h-3" />
                                                    {new Date(assessment.createdAt).toLocaleDateString()}
                                                </span>
                                                {assessment.round1?.percentage !== undefined && (
                                                    <span className="flex items-center gap-1.5">
                                                        Round 1: {assessment.round1.percentage}%
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-col items-start md:items-end gap-4">
                                        <span className={`inline-flex items-center gap-2 text-[9px] font-black px-4 py-2 rounded-xl uppercase tracking-widest border ${statusInfo.color}`}>
                                            {assessment.round1?.passed ? (
                                                <CheckCircle className="w-4 h-4" />
                                            ) : statusInfo.label.includes('Failed') ? (
                                                <XCircle className="w-4 h-4" />
                                            ) : (
                                                <AlertCircle className="w-4 h-4" />
                                            )}
                                            {statusInfo.label}
                                        </span>

                                        {statusInfo.canStart && (
                                            <Link
                                                href={`/portal/interviews/${assessment._id}`}
                                                className="p-3 px-6 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-black uppercase text-[10px] tracking-widest shadow-lg shadow-purple-600/20 hover:scale-105 transition-transform flex items-center gap-2"
                                            >
                                                <Play className="w-4 h-4" />
                                                Start Assessment
                                            </Link>
                                        )}

                                        {assessment.round1?.passed && !assessment.round2?.passed && assessment.status !== 'ROUND2_IN_PROGRESS' && (
                                            <div className="text-right">
                                                <p className="text-[9px] font-black uppercase tracking-widest opacity-40">Waiting for Round 2</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Tips */}
            <div className="mt-12 card shadow-xl p-8 border-none bg-purple-600/[0.03]">
                <h3 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-40 mb-6">Assessment Tips</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="p-4 rounded-xl bg-slate-500/5">
                        <p className="font-black text-sm mb-2" style={{ color: 'var(--text)' }}>⏱️ Time Limit</p>
                        <p className="text-[10px] font-bold opacity-60">Each round has a 15-minute time limit. Pace yourself!</p>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-500/5">
                        <p className="font-black text-sm mb-2" style={{ color: 'var(--text)' }}>📖 Read Carefully</p>
                        <p className="text-[10px] font-bold opacity-60">Read each question and all options before selecting.</p>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-500/5">
                        <p className="font-black text-sm mb-2" style={{ color: 'var(--text)' }}>✅ Review Answers</p>
                        <p className="text-[10px] font-bold opacity-60">Use the navigation to review before submitting.</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
