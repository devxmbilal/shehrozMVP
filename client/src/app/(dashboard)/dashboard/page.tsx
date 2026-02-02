'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { reportsApi, jobsApi, companyApi } from '@/lib/api';
import { Job } from '@/types';
import { Briefcase, Users, Search, MessageSquare, Zap, Clock, ShieldCheck, Trophy, ArrowUpRight } from 'lucide-react';

interface DashboardStats {
    jobs: { total: number; active: number };
    candidates: { total: number; byStage: Record<string, number> };
    interviews: { scheduled: number; completed: number };
}

export default function DashboardPage() {
    const { user } = useAuth();
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [company, setCompany] = useState<any>(null);
    const [recentJobs, setRecentJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [statsRes, jobsRes, companyRes] = await Promise.all([
                    reportsApi.summary(),
                    jobsApi.list({ status: 'ACTIVE' }),
                    companyApi.get(),
                ]);
                setStats(statsRes.data.summary);
                setRecentJobs(jobsRes.data.jobs.slice(0, 5));
                setCompany(companyRes.data.company);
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
            title: 'Active Jobs',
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
            title: 'Screening',
            value: stats?.candidates.byStage?.SCREENING || 0,
            icon: Search,
            color: 'yellow',
        },
        {
            title: 'Interviews',
            value: stats?.interviews.scheduled || 0,
            completed: stats?.interviews.completed || 0,
            icon: MessageSquare,
            color: 'purple',
        },
    ];

    const pipelineStages = [
        { name: 'Sourcing', key: 'SOURCING', color: 'bg-slate-500' },
        { name: 'Screening', key: 'SCREENING', color: 'bg-blue-500' },
        { name: 'AI Interview', key: 'AI_INTERVIEW', color: 'bg-purple-500' },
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

    return (
        <div className="animate-fadeIn max-w-7xl mx-auto pb-20">
            {/* Header */}
            <div className="mb-12">
                <h1 className="text-5xl font-black uppercase tracking-tighter" style={{ color: 'var(--text)' }}>
                    Command Center <span className="text-blue-600">_{user?.name?.split(' ')[0]}</span>
                </h1>
                <p className="opacity-40 mt-2 font-black uppercase text-[10px] tracking-[0.3em] italic">Operational intelligence & recruitment analytics</p>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
                {statCards.map((stat) => {
                    const Icon = stat.icon;
                    return (
                        <div key={stat.title} className="card shadow-2xl overflow-hidden border-none p-0 bg-slate-500/[0.02] relative group cursor-default">
                            <div className="absolute top-0 left-0 w-1 h-full bg-blue-600/20 group-hover:bg-blue-600 transition-colors"></div>
                            <div className="p-8">
                                <div className="flex items-start justify-between mb-8">
                                    <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-30">{stat.title}</p>
                                    <div className="p-3 rounded-2xl bg-blue-600/5 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-all shadow-lg group-hover:shadow-blue-600/20">
                                        <Icon className="w-5 h-5" />
                                    </div>
                                </div>
                                <p className="text-5xl font-black tracking-tighter" style={{ color: 'var(--text)' }}>{stat.value}</p>
                                <div className="mt-4 flex flex-wrap gap-2">
                                    {stat.total && (
                                        <span className="text-[9px] font-black bg-slate-500/5 px-2 py-1 rounded uppercase tracking-widest opacity-40">OF {stat.total} DEPLOYED</span>
                                    )}
                                    {stat.completed !== undefined && (
                                        <span className="text-[9px] font-black bg-green-600/10 text-green-600 px-2 py-1 rounded uppercase tracking-widest">{stat.completed} FINALIZED</span>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Subscription & Usage Widget */}
            {company && (
                <div className="mb-12 relative group animate-fadeIn">
                    <div className="absolute inset-0 bg-gradient-to-r from-blue-600/5 via-indigo-600/5 to-purple-600/5 rounded-[2.5rem] -m-1 group-hover:from-blue-600/10 group-hover:via-indigo-600/10 group-hover:to-purple-600/10 transition-all duration-700"></div>
                    <div className="relative card border-2 border-white/5 bg-slate-900/40 backdrop-blur-3xl rounded-[2.5rem] p-10 overflow-hidden shadow-2xl">
                        {/* Decorative side bar */}
                        <div className="absolute top-0 left-0 w-2 h-full bg-gradient-to-b from-blue-600 via-indigo-600 to-purple-600"></div>

                        <div className="flex flex-col lg:flex-row gap-12">
                            {/* Plan Info */}
                            <div className="lg:w-1/3 space-y-8">
                                <div>
                                    <div className="flex items-center gap-3 mb-4">
                                        <div className="p-2.5 rounded-xl bg-blue-600 text-white shadow-xl shadow-blue-600/40">
                                            <Zap className="w-5 h-5" />
                                        </div>
                                        <h3 className="text-[10px] font-black uppercase tracking-[0.4em] opacity-40">Operational Tier</h3>
                                    </div>
                                    <div className="flex items-end gap-4 mb-4">
                                        <h2 className="text-4xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>
                                            {company.subscriptionPlan?.replace('_', ' ') || 'PRO PLAN'}
                                        </h2>
                                        <span className="px-4 py-1.5 rounded-full bg-green-500/20 text-green-400 text-[10px] font-black uppercase tracking-widest animate-pulse mb-1">
                                            Active System
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest opacity-30 mt-4">
                                        <Clock className="w-4 h-4" />
                                        <span>Expiration: {new Date(company.subscriptionEndDate).toLocaleDateString()}</span>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="p-5 rounded-2xl bg-white/5 border border-white/5 space-y-1">
                                        <p className="text-[9px] font-black opacity-30 uppercase tracking-widest">Billing Cycle</p>
                                        <p className="font-black text-sm uppercase" style={{ color: 'var(--text)' }}>{company.subscriptionType || 'MONTHLY'}</p>
                                    </div>
                                    <div className="p-5 rounded-2xl bg-white/5 border border-white/5 space-y-1">
                                        <p className="text-[9px] font-black opacity-30 uppercase tracking-widest">System Status</p>
                                        <p className="font-black text-sm uppercase text-green-500">OPERATIONAL</p>
                                    </div>
                                </div>
                            </div>

                            {/* Usage Progress */}
                            <div className="flex-1 space-y-8">
                                <h3 className="text-[10px] font-black uppercase tracking-[0.4em] opacity-40 mb-2">Capacity Utilization</h3>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                                    {/* Jobs Usage */}
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-end mb-1">
                                            <div className="flex items-center gap-2">
                                                <Briefcase className="w-4 h-4 text-blue-500" />
                                                <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'var(--text)' }}>Unit Deployment</span>
                                            </div>
                                            <span className="text-[10px] font-black opacity-40">{company.currentJobCount} / {company.maxJobs === -1 ? '∞' : company.maxJobs}</span>
                                        </div>
                                        <div className="h-2.5 bg-white/5 rounded-full overflow-hidden p-0.5">
                                            <div
                                                className="h-full bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full transition-all duration-1000 shadow-[0_0_10px_rgba(37,99,235,0.4)]"
                                                style={{ width: `${company.maxJobs === -1 ? 10 : Math.min((company.currentJobCount / company.maxJobs) * 100, 100)}%` }}
                                            ></div>
                                        </div>
                                    </div>

                                    {/* Candidates Usage */}
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-end mb-1">
                                            <div className="flex items-center gap-2">
                                                <Users className="w-4 h-4 text-purple-500" />
                                                <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'var(--text)' }}>Entity Vetting</span>
                                            </div>
                                            <span className="text-[10px] font-black opacity-40">{company.currentMonthCandidates} / {company.maxCandidatesPerMonth === -1 ? '∞' : company.maxCandidatesPerMonth}</span>
                                        </div>
                                        <div className="h-2.5 bg-white/5 rounded-full overflow-hidden p-0.5">
                                            <div
                                                className="h-full bg-gradient-to-r from-purple-600 to-pink-600 rounded-full transition-all duration-1000 shadow-[0_0_10px_rgba(147,51,234,0.4)]"
                                                style={{ width: `${company.maxCandidatesPerMonth === -1 ? 10 : Math.min((company.currentMonthCandidates / company.maxCandidatesPerMonth) * 100, 100)}%` }}
                                            ></div>
                                        </div>
                                    </div>

                                    {/* Recruiters Usage */}
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-end mb-1">
                                            <div className="flex items-center gap-2">
                                                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                                                <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'var(--text)' }}>Access Nodes</span>
                                            </div>
                                            <span className="text-[10px] font-black opacity-40">{company.currentRecruiterCount} / {company.maxRecruiters === -1 ? '∞' : company.maxRecruiters}</span>
                                        </div>
                                        <div className="h-2.5 bg-white/5 rounded-full overflow-hidden p-0.5">
                                            <div
                                                className="h-full bg-gradient-to-r from-emerald-600 to-teal-600 rounded-full transition-all duration-1000 shadow-[0_0_10px_rgba(16,185,129,0.4)]"
                                                style={{ width: `${company.maxRecruiters === -1 ? 10 : Math.min((company.currentRecruiterCount / company.maxRecruiters) * 100, 100)}%` }}
                                            ></div>
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-6 border-t border-white/5 flex items-center justify-between">
                                    <div className="flex items-center gap-6">
                                        <div className="flex items-center gap-2">
                                            <Trophy className="w-4 h-4 text-amber-500" />
                                            <span className="text-[9px] font-black uppercase tracking-widest opacity-60">Premium Support Protocol Enabled</span>
                                        </div>
                                        <div className="w-1 h-1 bg-white/20 rounded-full"></div>
                                        <div className="flex items-center gap-2">
                                            <Zap className="w-4 h-4 text-blue-500" />
                                            <span className="text-[9px] font-black uppercase tracking-widest opacity-60">High-Priority AI Synthesis</span>
                                        </div>
                                    </div>
                                    <button className="flex items-center gap-2 text-[9px] font-black uppercase tracking-widest text-blue-500 hover:text-blue-400 transition-colors group">
                                        Enterprise Upgrade Required <ArrowUpRight className="w-3 h-3 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                {/* Pipeline Chart */}
                <div className="lg:col-span-2 card shadow-2xl p-10 relative overflow-hidden bg-slate-500/[0.02] border-none">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/5 rounded-bl-full -mr-10 -mt-10"></div>
                    <h2 className="text-[10px] font-black uppercase mb-12 tracking-[0.3em] opacity-30 flex items-center gap-4">
                        Acquisition Pipeline
                        <div className="h-px flex-1 bg-slate-500/5"></div>
                    </h2>
                    <div className="space-y-10">
                        {pipelineStages.map((stage) => {
                            const count = stats?.candidates.byStage?.[stage.key] || 0;
                            const total = stats?.candidates.total || 1;
                            const percentage = Math.round((count / total) * 100);
                            return (
                                <div key={stage.key} className="relative">
                                    <div className="flex justify-between text-[10px] font-black uppercase tracking-widest mb-4">
                                        <span style={{ color: 'var(--text)' }}>{stage.name}</span>
                                        <span className="opacity-30 italic">{count} Entities</span>
                                    </div>
                                    <div className="h-2.5 bg-slate-500/5 rounded-full overflow-hidden shadow-inner">
                                        <div
                                            className={`h-full ${stage.color} rounded-full transition-all duration-1000 ease-out shadow-2xl`}
                                            style={{ width: `${Math.max(percentage, 2)}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Recent Jobs */}
                <div className="card shadow-2xl p-0 overflow-hidden bg-slate-500/[0.02] border-none flex flex-col">
                    <div className="p-8 pb-4">
                        <div className="flex items-center justify-between mb-10">
                            <h2 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-30">Active Units</h2>
                            <Link href="/jobs" className="text-blue-600 text-[10px] font-black uppercase tracking-widest hover:underline">
                                Sync all ROLESETs →
                            </Link>
                        </div>
                        <div className="space-y-4 max-h-[400px] overflow-y-auto no-scrollbar pr-2">
                            {recentJobs.length === 0 ? (
                                <div className="text-center py-20 border-2 border-dashed border-slate-500/10 rounded-3xl">
                                    <p className="opacity-20 italic font-black uppercase text-[10px] tracking-widest">No active deployments</p>
                                </div>
                            ) : (
                                recentJobs.map((job) => (
                                    <Link
                                        key={job._id}
                                        href={`/jobs/${job._id}`}
                                        className="block p-6 rounded-2xl bg-slate-500/[0.03] hover:bg-blue-600/[0.05] border border-transparent hover:border-blue-600/10 transition-all group relative overflow-hidden"
                                    >
                                        <div className="absolute top-0 right-0 w-1 h-full bg-blue-600 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                                        <p className="font-bold group-hover:text-blue-600 transition-colors uppercase text-sm tracking-tight" style={{ color: 'var(--text)' }}>{job.title}</p>
                                        <div className="flex items-center gap-3 mt-3">
                                            <span className="text-[9px] font-black px-2 py-1 rounded bg-blue-600/5 text-blue-600 uppercase tracking-widest">{job.industry}</span>
                                            <span className="text-[9px] font-black opacity-30 uppercase tracking-[0.1em]">{job.seniority}</span>
                                        </div>
                                    </Link>
                                ))
                            )}
                        </div>
                    </div>
                    <div className="mt-auto p-8 pt-4">
                        <Link
                            href="/jobs/new"
                            className="p-4 rounded-2xl bg-blue-600 text-white shadow-2xl shadow-blue-600/30 font-black uppercase text-[10px] tracking-[0.3em] hover:scale-[1.02] transition-transform w-full inline-block text-center"
                        >
                            + Deploy New Unit
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
