'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { jobsApi } from '@/lib/api';
import { Job } from '@/types';
import { Briefcase, Eye, Edit3, Trash2, X } from 'lucide-react';

const statusColors: Record<string, string> = {
    ACTIVE: 'badge-success',
    DRAFT: 'badge-warning',
    PAUSED: 'badge-info',
    CLOSED: 'badge-danger',
};

export default function JobsPage() {
    const router = useRouter();
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('');
    const [deleteModalJob, setDeleteModalJob] = useState<Job | null>(null);
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        fetchJobs();
    }, [filter]);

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

    const handleDelete = async () => {
        if (!deleteModalJob) return;
        setDeleting(true);
        try {
            await jobsApi.delete(deleteModalJob._id);
            setJobs(jobs.filter(j => j._id !== deleteModalJob._id));
            setDeleteModalJob(null);
        } catch (error) {
            console.error('Failed to delete job:', error);
        } finally {
            setDeleting(false);
        }
    };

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
                        <div
                            key={job._id}
                            className="card group hover:scale-[1.01] transition-all shadow-2xl p-0 overflow-hidden border-none bg-slate-500/[0.02] flex flex-col relative"
                        >
                            <div className="absolute top-0 left-0 w-full h-1 bg-blue-600 opacity-0 group-hover:opacity-100 transition-opacity"></div>

                            {/* Card Body - Clickable for View */}
                            <Link href={`/jobs/${job._id}`} className="p-8 pb-4 block">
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
                            </Link>

                            {/* Tags */}
                            <div className="p-8 pt-4 flex gap-2 flex-wrap border-t border-slate-500/5 bg-slate-500/[0.02]">
                                <span className="text-[8px] font-black px-2 py-1.5 rounded-lg bg-blue-600/5 text-blue-600 uppercase tracking-widest shadow-sm">{job.industry}</span>
                                <span className="text-[8px] font-black px-2 py-1.5 rounded-lg bg-indigo-600/5 text-indigo-600 uppercase tracking-widest shadow-sm">{job.seniority}</span>
                                {job.location && (
                                    <span className="text-[8px] font-black px-2 py-1.5 rounded-lg bg-slate-500/10 opacity-60 uppercase tracking-widest shadow-sm">{job.location}</span>
                                )}
                            </div>

                            {/* Action Buttons - Always visible at bottom */}
                            <div className="p-4 pt-0 flex gap-2 border-t border-slate-500/5">
                                <Link
                                    href={`/jobs/${job._id}`}
                                    className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg bg-blue-600/10 text-blue-600 hover:bg-blue-600/20 transition-all text-[10px] font-black uppercase tracking-widest"
                                >
                                    <Eye className="w-3.5 h-3.5" />
                                    View
                                </Link>
                                <Link
                                    href={`/jobs/${job._id}/edit`}
                                    className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg bg-emerald-600/10 text-emerald-600 hover:bg-emerald-600/20 transition-all text-[10px] font-black uppercase tracking-widest"
                                >
                                    <Edit3 className="w-3.5 h-3.5" />
                                    Edit
                                </Link>
                                <button
                                    onClick={() => setDeleteModalJob(job)}
                                    className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg bg-red-600/10 text-red-600 hover:bg-red-600/20 transition-all text-[10px] font-black uppercase tracking-widest"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {deleteModalJob && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="rounded-2xl shadow-2xl max-w-md w-full p-8" style={{ background: 'var(--surface)' }}>
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-lg font-black uppercase tracking-tight text-red-600 flex items-center gap-2">
                                <Trash2 className="w-5 h-5" />
                                Delete Job
                            </h3>
                            <button
                                onClick={() => setDeleteModalJob(null)}
                                className="p-2 rounded-lg hover:bg-slate-500/10 transition-all"
                            >
                                <X className="w-5 h-5 opacity-60" />
                            </button>
                        </div>

                        <p className="text-sm font-medium opacity-70 mb-4">
                            Are you sure you want to delete this job?
                        </p>
                        <div className="p-4 rounded-xl bg-red-600/5 border border-red-600/10 mb-6">
                            <p className="font-black text-lg">{deleteModalJob.title}</p>
                            <p className="text-sm opacity-60">{deleteModalJob.industry} • {deleteModalJob.seniority}</p>
                        </div>
                        <p className="text-xs font-bold text-red-600 mb-6">
                            ⚠️ This action cannot be undone. All associated candidates will also be affected.
                        </p>

                        <div className="flex gap-3">
                            <button
                                onClick={() => setDeleteModalJob(null)}
                                disabled={deleting}
                                className="flex-1 px-4 py-3 rounded-xl border border-slate-500/20 text-[10px] font-black uppercase tracking-widest hover:bg-slate-500/10 transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleDelete}
                                disabled={deleting}
                                className="flex-1 px-4 py-3 rounded-xl bg-red-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-red-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {deleting ? (
                                    <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
                                ) : (
                                    <>
                                        <Trash2 className="w-4 h-4" />
                                        Delete
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
