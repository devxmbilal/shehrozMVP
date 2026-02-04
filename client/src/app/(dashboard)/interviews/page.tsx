'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { interviewsApi } from '@/lib/api';
import { Interview } from '@/types';

const statusColors: Record<string, string> = {
    SCHEDULED: 'badge-info',
    IN_PROGRESS: 'badge-warning',
    COMPLETED: 'badge-success',
    CANCELLED: 'badge-danger',
};

export default function InterviewsPage() {
    const [interviews, setInterviews] = useState<Interview[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('');

    useEffect(() => {
        const fetchInterviews = async () => {
            try {
                const res = await interviewsApi.list(filter ? { status: filter } : {});
                setInterviews(res.data.interviews);
            } catch (error) {
                console.error('Failed to fetch interviews:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchInterviews();
    }, [filter]);

    const filters = ['', 'SCHEDULED', 'IN_PROGRESS', 'COMPLETED'];

    return (
        <div className="animate-fadeIn">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-6 mb-10">
                <div>
                    <h1 className="text-4xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>Manual Interview</h1>
                    <p className="opacity-60 mt-1 font-medium italic">Schedule and track in-person/video interviews</p>
                </div>
            </div>

            {/* Filters */}
            <div className="flex gap-2 mb-8 p-1.5 rounded-2xl bg-slate-500/5 w-fit">
                {filters.map((f) => (
                    <button
                        key={f || 'all'}
                        onClick={() => setFilter(f)}
                        className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${filter === f
                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/25'
                            : 'opacity-40 hover:opacity-100 hover:bg-slate-500/5'}`}
                    >
                        {f || 'All Sessions'}
                    </button>
                ))}
            </div>

            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
                </div>
            ) : interviews.length === 0 ? (
                <div className="card text-center py-24 border-2 border-dashed border-slate-500/10">
                    <span className="text-6xl mb-6 block grayscale opacity-30">🎯</span>
                    <h3 className="text-xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>No active sessions</h3>
                    <p className="opacity-40 text-sm font-bold mt-2 uppercase tracking-widest">Schedule interviews from candidate profiles to begin</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {interviews.map((interview) => {
                        const candidate = interview.candidate as any;
                        return (
                            <Link
                                key={interview._id}
                                href={`/interviews/${interview._id}`}
                                className="card group hover:scale-[1.02] cursor-pointer transition-all border border-transparent hover:border-blue-500/20 shadow-xl overflow-hidden relative"
                            >
                                <div className="absolute top-0 right-0 w-24 h-24 bg-blue-600/5 rounded-bl-full -mr-12 -mt-12 transition-all group-hover:scale-150" />

                                <div className="flex items-start justify-between mb-6 relative z-10">
                                    <span className={`text-[8px] font-black px-2 py-1 rounded uppercase tracking-tighter ${statusColors[interview.status]}`}>
                                        {interview.status.replace('_', ' ')}
                                    </span>
                                    {interview.overallScore !== undefined && (
                                        <div className="text-right">
                                            <span className="text-2xl font-black text-blue-600">
                                                {interview.overallScore}%
                                            </span>
                                            <p className="text-[8px] font-black opacity-30 uppercase tracking-tighter">AI Score</p>
                                        </div>
                                    )}
                                </div>

                                <div className="relative z-10">
                                    <h3 className="text-xl font-black uppercase tracking-tight group-hover:text-blue-600 transition-colors" style={{ color: 'var(--text)' }}>
                                        {candidate?.name || 'Candidate'}
                                    </h3>
                                    <p className="opacity-40 text-xs font-bold font-mono mt-1">{candidate?.email}</p>
                                </div>

                                <div className="mt-8 pt-6 border-t border-slate-500/5 relative z-10 space-y-3">
                                    <div className="flex items-center gap-3 opacity-60">
                                        <span className="text-xs">📅</span>
                                        <span className="text-[10px] font-black uppercase tracking-widest">
                                            {interview.scheduledAt ? new Date(interview.scheduledAt).toLocaleString('en-US', {
                                                month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                                            }) : 'Not Started'}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-3 opacity-60">
                                        <span className="text-xs">📝</span>
                                        <span className="text-[10px] font-black uppercase tracking-widest">
                                            {interview.questions?.length || 0} Questions Evaluated
                                        </span>
                                    </div>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
