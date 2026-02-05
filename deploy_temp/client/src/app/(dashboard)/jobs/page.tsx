'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { jobsApi } from '@/lib/api';
import { Job } from '@/types';
import { Briefcase } from 'lucide-react';

const statusColors: Record<string, string> = {
    ACTIVE: 'badge-success',
    DRAFT: 'badge-warning',
    PAUSED: 'badge-info',
    CLOSED: 'badge-danger',
};

export default function JobsPage() {
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('');

    useEffect(() => {
        const fetchJobs = async () => {
            try {
                const res = await jobsApi.list(filter ? { status: filter } : {});
                setJobs(res.data.jobs);
            } catch (error) {
                console.error('Failed to fetch jobs:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchJobs();
    }, [filter]);

    const filters = ['', 'ACTIVE', 'DRAFT', 'PAUSED', 'CLOSED'];

    return (
        <div className="animate-fadeIn">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-6 mb-10">
                <div>
                    <h1 className="text-4xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>JD & CV Assessment</h1>
                    <p className="opacity-60 mt-1 font-medium italic">Create Job Descriptions & Assess Candidate CVs</p>
                </div>
                <Link href="/jobs/new" className="p-3 px-6 rounded-xl bg-blue-600 text-white shadow-xl shadow-blue-600/20 flex items-center gap-2 font-black uppercase text-[10px] tracking-widest hover:scale-[1.02] transition-transform">
                    + Create New JD
                </Link>
            </div>

            {/* Filters */}
            <div className="flex gap-3 mb-10 overflow-x-auto pb-4 no-scrollbar">
                {filters.map((f) => (
                    <button
                        key={f || 'all'}
                        onClick={() => setFilter(f)}
                        className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all whitespace-nowrap ${filter === f
                            ? 'bg-blue-600 text-white shadow-xl shadow-blue-600/25 scale-105'
                            : 'bg-slate-500/5 hover:bg-slate-500/10 opacity-40 hover:opacity-100'}`}
                    >
                        {f || 'All Postings'}
                    </button>
                ))}
            </div>

            {/* Jobs Grid */}
            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
                </div>
            ) : jobs.length === 0 ? (
                <div className="card text-center py-24 border-2 border-dashed border-slate-500/10">
                    <div className="w-24 h-24 bg-blue-600/5 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-xl shadow-blue-600/5 rotate-3">
                        <Briefcase className="w-10 h-10 text-blue-600" />
                    </div>
                    <h3 className="text-2xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>No Active Mandates</h3>
                    <p className="opacity-40 text-sm font-bold mt-3 uppercase tracking-widest max-w-sm mx-auto p-4 italic">The talent landscape is empty. Deploy your first role to begin the AI-driven vetting sequence.</p>
                    <Link href="/jobs/new" className="p-4 px-10 rounded-xl bg-blue-600 text-white shadow-2xl shadow-blue-600/30 inline-flex items-center gap-3 font-black uppercase text-[10px] tracking-widest hover:scale-[1.05] transition-transform mt-8">
                        Launch Initial Posting
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pb-10">
                    {jobs.map((job) => (
                        <Link
                            key={job._id}
                            href={`/jobs/${job._id}`}
                            className="card group hover:scale-[1.02] transition-all shadow-2xl p-0 overflow-hidden border-none bg-slate-500/[0.02] flex flex-col"
                        >
                            <div className="absolute top-0 left-0 w-full h-1 bg-blue-600 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                            <div className="p-8 pb-4">
                                <div className="flex items-center justify-between mb-8">
                                    <span className={`text-[9px] font-black px-3 py-1 rounded uppercase tracking-[0.2em] shadow-sm ${statusColors[job.status]}`}>{job.status}</span>
                                    <span className="text-[9px] font-black opacity-30 uppercase tracking-widest">
                                        DEP: {new Date(job.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                    </span>
                                </div>
                                <h3 className="text-xl font-black group-hover:text-blue-600 transition-colors uppercase tracking-[0.05em] leading-[1.1]" style={{ color: 'var(--text)' }}>
                                    {job.title}
                                </h3>
                                <p className="opacity-40 mt-5 text-sm line-clamp-3 font-medium italic leading-relaxed">
                                    {job.description}
                                </p>
                            </div>
                            <div className="mt-auto p-8 pt-4 flex gap-2 flex-wrap border-t border-slate-500/5 bg-slate-500/[0.02]">
                                <span className="text-[8px] font-black px-2 py-1.5 rounded-lg bg-blue-600/5 text-blue-600 uppercase tracking-widest shadow-sm">{job.industry}</span>
                                <span className="text-[8px] font-black px-2 py-1.5 rounded-lg bg-indigo-600/5 text-indigo-600 uppercase tracking-widest shadow-sm">{job.seniority}</span>
                                {job.location && (
                                    <span className="text-[8px] font-black px-2 py-1.5 rounded-lg bg-slate-500/10 opacity-60 uppercase tracking-widest shadow-sm">{job.location}</span>
                                )}
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}
