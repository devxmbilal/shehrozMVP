'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { reportsApi, jobsApi, companyApi } from '@/lib/api';
import { Job } from '@/types';
import { Briefcase, Users, Search, MessageSquare } from 'lucide-react';

interface DashboardStats {
    jobs: { total: number; active: number };
    candidates: { total: number; byStage: Record<string, number> };
    interviews: { scheduled: number; completed: number };
}

interface CompanyUsage {
    plan: { key: string; name: string };
    limits: { maxJobs: number; maxRecruiters: number; maxCandidatesPerMonth: number };
    usage: { jobs: number; cvAnalysesThisMonth: number };
    remaining: { jobs: number; cvAnalysesThisMonth: number };
    subscriptionEndDate: string;
    isActive: boolean;
}

export default function DashboardPage() {
    const { user } = useAuth();
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [recentJobs, setRecentJobs] = useState<Job[]>([]);
    const [usage, setUsage] = useState<CompanyUsage | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [statsRes, jobsRes, usageRes] = await Promise.all([
                    reportsApi.summary(),
                    jobsApi.list({ status: 'ACTIVE' }),
                    companyApi.usage(),
                ]);
                setStats(statsRes.data.summary);
                setRecentJobs(jobsRes.data.jobs.slice(0, 5));
                setUsage(usageRes.data);
            } catch (error) {
                console.error('Failed to fetch dashboard data:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const statCards = [
        {
            title: 'Active JDs',
            value: stats?.jobs.active || 0,
            total: stats?.jobs.total || 0,
            icon: Briefcase,
            color: 'blue',
        },
        {
            title: 'Total Candidates',
            value: stats?.candidates.total || 0,
            icon: Users,
            color: 'green',
        },
        {
            title: 'In Pipeline',
            value: stats?.candidates.byStage?.SCREENING || 0,
            icon: Search,
            color: 'yellow',
        },
        {
            title: 'Manual Interviews',
            value: stats?.interviews.scheduled || 0,
            completed: stats?.interviews.completed || 0,
            icon: MessageSquare,
            color: 'purple',
        },
    ];

    const pipelineStages = [
        { name: 'Sourcing', key: 'SOURCING', color: 'bg-slate-500' },
        { name: 'Screening', key: 'SCREENING', color: 'bg-blue-500' },
        { name: 'AI Assessment', key: 'AI_INTERVIEW', color: 'bg-purple-500' },
        { name: 'Manual Interview', key: 'MANUAL_INTERVIEW', color: 'bg-yellow-500' },
        { name: 'Selected', key: 'SELECTED', color: 'bg-green-500' },
    ];

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
        );
    }

    const formatLimit = (limit: number) => (limit === -1 ? 'Unlimited' : limit.toString());
    const calcPercent = (used: number, limit: number) => {
        if (limit === -1) return 100;
        if (limit <= 0) return 0;
        return Math.min(100, Math.round((used / limit) * 100));
    };

    return (
        <div className="animate-fadeIn">
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-white">
                    Welcome back, {user?.name?.split(' ')[0]} 👋
                </h1>
                <p className="text-slate-400 mt-1">Here's what's happening with your recruitment today.</p>
            </div>

            {/* Plan & Limits */}
            {usage && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <div className="card">
                        <p className="text-xs uppercase tracking-widest text-slate-500">Plan</p>
                        <p className="text-2xl font-bold text-white mt-2">{usage.plan?.name || usage.plan?.key}</p>
                        <p className="text-xs text-slate-500 mt-1">
                            Expires {usage.subscriptionEndDate ? new Date(usage.subscriptionEndDate).toLocaleDateString() : 'N/A'}
                        </p>
                        <span className={`inline-block mt-3 text-[10px] font-bold uppercase px-2 py-1 rounded ${usage.isActive ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                            {usage.isActive ? 'Active' : 'Inactive'}
                        </span>
                    </div>

                    <div className="card">
                        <p className="text-xs uppercase tracking-widest text-slate-500">Job Limit</p>
                        <p className="text-2xl font-bold text-white mt-2">{usage.usage.jobs} / {formatLimit(usage.limits.maxJobs)}</p>
                        <div className="h-2 bg-slate-700 rounded-full overflow-hidden mt-3">
                            <div
                                className="h-full bg-blue-500"
                                style={{ width: `${calcPercent(usage.usage.jobs, usage.limits.maxJobs)}%` }}
                            />
                        </div>
                        <p className="text-xs text-slate-500 mt-2">Remaining: {formatLimit(usage.remaining.jobs)}</p>
                    </div>

                    <div className="card">
                        <p className="text-xs uppercase tracking-widest text-slate-500">CV Analyses (This Month)</p>
                        <p className="text-2xl font-bold text-white mt-2">{usage.usage.cvAnalysesThisMonth} / {formatLimit(usage.limits.maxCandidatesPerMonth)}</p>
                        <div className="h-2 bg-slate-700 rounded-full overflow-hidden mt-3">
                            <div
                                className="h-full bg-purple-500"
                                style={{ width: `${calcPercent(usage.usage.cvAnalysesThisMonth, usage.limits.maxCandidatesPerMonth)}%` }}
                            />
                        </div>
                        <p className="text-xs text-slate-500 mt-2">Remaining: {formatLimit(usage.remaining.cvAnalysesThisMonth)}</p>
                    </div>
                </div>
            )}

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {statCards.map((stat) => {
                    const Icon = stat.icon;
                    return (
                        <div key={stat.title} className="card hover:border-blue-500/50 transition-all">
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-slate-400 text-sm">{stat.title}</p>
                                    <p className="text-3xl font-bold text-white mt-1">{stat.value}</p>
                                    {stat.total && (
                                        <p className="text-xs text-slate-500 mt-1">of {stat.total} total</p>
                                    )}
                                    {stat.completed !== undefined && (
                                        <p className="text-xs text-green-400 mt-1">{stat.completed} completed</p>
                                    )}
                                </div>
                                <Icon className="w-8 h-8 text-slate-500" />
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Pipeline Chart */}
                <div className="lg:col-span-2 card">
                    <h2 className="text-xl font-semibold mb-4">Candidate Pipeline</h2>
                    <div className="space-y-4">
                        {pipelineStages.map((stage) => {
                            const count = stats?.candidates.byStage?.[stage.key] || 0;
                            const total = stats?.candidates.total || 1;
                            const percentage = Math.round((count / total) * 100);
                            return (
                                <div key={stage.key}>
                                    <div className="flex justify-between text-sm mb-1">
                                        <span className="text-slate-300">{stage.name}</span>
                                        <span className="text-slate-400">{count} candidates</span>
                                    </div>
                                    <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
                                        <div
                                            className={`h-full ${stage.color} rounded-full transition-all duration-500`}
                                            style={{ width: `${percentage}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Recent Jobs */}
                <div className="card">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-semibold">Active Jobs</h2>
                        <Link href="/jobs" className="text-blue-400 text-sm hover:text-blue-300">
                            View all →
                        </Link>
                    </div>
                    <div className="space-y-3">
                        {recentJobs.length === 0 ? (
                            <p className="text-slate-400 text-center py-8">No active jobs yet</p>
                        ) : (
                            recentJobs.map((job) => (
                                <Link
                                    key={job._id}
                                    href={`/jobs/${job._id}`}
                                    className="block p-3 bg-slate-700/30 rounded-lg hover:bg-slate-700/50 transition-all"
                                >
                                    <p className="font-medium text-white">{job.title}</p>
                                    <p className="text-xs text-slate-400 mt-1">
                                        {job.industry} • {job.seniority}
                                    </p>
                                </Link>
                            ))
                        )}
                    </div>
                    <Link
                        href="/jobs/new"
                        className="btn btn-primary w-full justify-center mt-4"
                    >
                        + Create New Job
                    </Link>
                </div>
            </div>
        </div>
    );
}
