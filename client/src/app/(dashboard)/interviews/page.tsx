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
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white">Interviews</h1>
                    <p className="text-slate-400 mt-1">Manage your interview sessions</p>
                </div>
            </div>

            {/* Filters */}
            <div className="flex gap-2 mb-6">
                {filters.map((f) => (
                    <button
                        key={f || 'all'}
                        onClick={() => setFilter(f)}
                        className={`btn ${filter === f ? 'btn-primary' : 'btn-ghost'}`}
                    >
                        {f || 'All'}
                    </button>
                ))}
            </div>

            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
                </div>
            ) : interviews.length === 0 ? (
                <div className="card text-center py-16">
                    <span className="text-6xl mb-4 block">🎯</span>
                    <h3 className="text-xl font-semibold mb-2">No interviews scheduled</h3>
                    <p className="text-slate-400">Create interviews from candidate profiles</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {interviews.map((interview) => {
                        const candidate = interview.candidate as any;
                        return (
                            <Link
                                key={interview._id}
                                href={`/interviews/${interview._id}`}
                                className="card hover:border-blue-500/50 transition-all"
                            >
                                <div className="flex items-start justify-between mb-4">
                                    <span className={`badge ${statusColors[interview.status]}`}>
                                        {interview.status}
                                    </span>
                                    {interview.overallScore !== undefined && (
                                        <span className="text-lg font-bold text-blue-400">
                                            {interview.overallScore}%
                                        </span>
                                    )}
                                </div>
                                <h3 className="text-xl font-semibold text-white">
                                    {candidate?.name || 'Candidate'}
                                </h3>
                                <p className="text-slate-400 text-sm mt-1">{candidate?.email}</p>
                                <div className="mt-4 text-sm text-slate-400">
                                    {interview.scheduledAt && (
                                        <p>📅 {new Date(interview.scheduledAt).toLocaleString()}</p>
                                    )}
                                    <p className="mt-1">📝 {interview.questions?.length || 0} questions</p>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
