'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Video, Calendar, Clock, Building2, Play, CheckCircle } from 'lucide-react';

interface Interview {
    _id: string;
    status: string;
    scheduledAt?: string;
    completedAt?: string;
    score?: number;
    candidate: {
        _id: string;
        job: {
            _id: string;
            title: string;
        };
    };
    company: {
        name: string;
        logo?: string;
    };
}

export default function MyInterviewsPage() {
    const [interviews, setInterviews] = useState<Interview[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchInterviews = async () => {
            try {
                const token = localStorage.getItem('candidateToken');
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/candidate/interviews`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                const data = await res.json();
                setInterviews(data.interviews || []);
            } catch (error) {
                console.error('Failed to fetch interviews:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchInterviews();
    }, []);

    const statusColors: Record<string, string> = {
        PENDING: 'text-yellow-600 bg-yellow-600/10 border-yellow-600/20',
        IN_PROGRESS: 'text-blue-600 bg-blue-600/10 border-blue-600/20',
        COMPLETED: 'text-green-600 bg-green-600/10 border-green-600/20',
        CANCELLED: 'text-red-600 bg-red-600/10 border-red-600/20',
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
                <p className="opacity-40 mt-2 font-black uppercase text-[10px] tracking-[0.3em]">View and attend your scheduled interviews</p>
            </div>

            {interviews.length === 0 ? (
                <div className="card shadow-xl p-16 text-center border-none bg-slate-500/[0.02]">
                    <Video className="w-16 h-16 mx-auto mb-6 opacity-20" />
                    <p className="opacity-30 font-black uppercase text-[10px] tracking-widest italic mb-4">No interviews scheduled</p>
                    <p className="text-sm opacity-40 max-w-md mx-auto">
                        Interviews will appear here once your applications progress to the interview stage.
                    </p>
                </div>
            ) : (
                <div className="space-y-6">
                    {interviews.map((interview) => (
                        <div
                            key={interview._id}
                            className="card shadow-xl p-8 border-none bg-slate-500/[0.02] relative overflow-hidden"
                        >
                            {interview.status === 'PENDING' && (
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-yellow-600 to-orange-600"></div>
                            )}
                            {interview.status === 'COMPLETED' && (
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-green-600 to-emerald-600"></div>
                            )}

                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                                <div className="flex items-start gap-4">
                                    <div className="w-14 h-14 rounded-2xl bg-purple-600/10 flex items-center justify-center text-purple-600 flex-shrink-0">
                                        <Video className="w-7 h-7" />
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-1">{interview.company?.name}</p>
                                        <h3 className="text-xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>
                                            {interview.candidate?.job?.title || 'Interview'}
                                        </h3>

                                        {interview.scheduledAt && (
                                            <div className="flex items-center gap-4 mt-3 text-[10px] font-bold opacity-60">
                                                <span className="flex items-center gap-1.5">
                                                    <Calendar className="w-3 h-3" />
                                                    {new Date(interview.scheduledAt).toLocaleDateString()}
                                                </span>
                                                <span className="flex items-center gap-1.5">
                                                    <Clock className="w-3 h-3" />
                                                    {new Date(interview.scheduledAt).toLocaleTimeString()}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="flex flex-col items-start md:items-end gap-4">
                                    <span className={`inline-flex items-center gap-2 text-[9px] font-black px-4 py-2 rounded-xl uppercase tracking-widest border ${statusColors[interview.status]}`}>
                                        {interview.status === 'COMPLETED' ? <CheckCircle className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                                        {interview.status}
                                    </span>

                                    {interview.status === 'PENDING' && (
                                        <Link
                                            href={`/interview/${interview._id}`}
                                            target="_blank"
                                            className="p-3 px-6 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-black uppercase text-[10px] tracking-widest shadow-lg shadow-purple-600/20 hover:scale-105 transition-transform flex items-center gap-2"
                                        >
                                            <Play className="w-4 h-4" />
                                            Start Interview
                                        </Link>
                                    )}

                                    {interview.status === 'COMPLETED' && interview.score !== undefined && (
                                        <div className="text-right">
                                            <p className="text-[9px] font-black uppercase tracking-widest opacity-40">Score</p>
                                            <p className="text-2xl font-black text-green-600">{interview.score}%</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Tips */}
            <div className="mt-12 card shadow-xl p-8 border-none bg-purple-600/[0.03]">
                <h3 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-40 mb-6">Interview Tips</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="p-4 rounded-xl bg-slate-500/5">
                        <p className="font-black text-sm mb-2" style={{ color: 'var(--text)' }}>📹 Test Your Camera</p>
                        <p className="text-[10px] font-bold opacity-60">Make sure your webcam and microphone are working properly.</p>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-500/5">
                        <p className="font-black text-sm mb-2" style={{ color: 'var(--text)' }}>🌐 Stable Connection</p>
                        <p className="text-[10px] font-bold opacity-60">Use a reliable internet connection for best experience.</p>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-500/5">
                        <p className="font-black text-sm mb-2" style={{ color: 'var(--text)' }}>🤫 Quiet Environment</p>
                        <p className="text-[10px] font-bold opacity-60">Find a quiet place without background noise.</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
