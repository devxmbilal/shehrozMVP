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
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white">Jobs</h1>
                    <p className="text-slate-400 mt-1">Manage your job postings</p>
                </div>
                <Link href="/jobs/new" className="btn btn-primary">
                    + Create Job
                </Link>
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

            {/* Jobs Grid */}
            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
                </div>
            ) : jobs.length === 0 ? (
                <div className="card text-center py-16">
                    <Briefcase className="w-16 h-16 mx-auto mb-4 text-slate-600" />
                    <h3 className="text-xl font-semibold mb-2">No jobs found</h3>
                    <p className="text-slate-400 mb-6">Create your first job to get started</p>
                    <Link href="/jobs/new" className="btn btn-primary inline-flex">
                        + Create Job
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {jobs.map((job) => (
                        <Link
                            key={job._id}
                            href={`/jobs/${job._id}`}
                            className="card hover:border-blue-500/50 transition-all group"
                        >
                            <div className="flex items-start justify-between mb-4">
                                <span className={`badge ${statusColors[job.status]}`}>{job.status}</span>
                                <span className="text-slate-400 text-sm">
                                    {new Date(job.createdAt).toLocaleDateString()}
                                </span>
                            </div>
                            <h3 className="text-xl font-semibold text-white group-hover:text-blue-400 transition-colors">
                                {job.title}
                            </h3>
                            <p className="text-slate-400 mt-2 text-sm line-clamp-2">
                                {job.description.substring(0, 120)}...
                            </p>
                            <div className="flex gap-2 mt-4 flex-wrap">
                                <span className="text-xs bg-slate-700 px-2 py-1 rounded">{job.industry}</span>
                                <span className="text-xs bg-slate-700 px-2 py-1 rounded">{job.seniority}</span>
                                {job.location && (
                                    <span className="text-xs bg-slate-700 px-2 py-1 rounded">{job.location}</span>
                                )}
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}
