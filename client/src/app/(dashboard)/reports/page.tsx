'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { reportsApi, jobsApi } from '@/lib/api';
import { Job } from '@/types';
import { Printer, BarChart2, Brain } from 'lucide-react';

const statusColors: Record<string, string> = {
    ACTIVE: 'badge-success',
    DRAFT: 'badge-warning',
    PAUSED: 'badge-info',
    CLOSED: 'badge-danger',
};

export default function ReportsPage() {
    const [summary, setSummary] = useState<any>(null);
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [summaryRes, jobsRes] = await Promise.all([
                    reportsApi.summary(),
                    jobsApi.list(),
                ]);
                setSummary(summaryRes.data.summary);
                setJobs(jobsRes.data.jobs);
            } catch (error) {
                console.error('Failed to fetch reports:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const handlePrint = () => {
        window.print();
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
        );
    }

    return (
        <div className="animate-fadeIn max-w-7xl mx-auto pb-20">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-8 mb-12">
                <div>
                    <h1 className="text-5xl font-black uppercase tracking-tighter flex items-center gap-4" style={{ color: 'var(--text)' }}>
                        <BarChart2 className="w-10 h-10 text-blue-600" />
                        Analytic Suite
                    </h1>
                    <p className="opacity-40 mt-2 font-black uppercase text-[10px] tracking-[0.3em] italic">Deep-dive recruitment telemetry and performance vectors</p>
                </div>
                <button
                    onClick={handlePrint}
                    className="p-3.5 px-8 rounded-2xl bg-slate-500/5 hover:bg-slate-500/10 border border-slate-500/10 transition-all flex items-center gap-3 text-[10px] font-black uppercase tracking-widest no-print"
                >
                    <Printer className="w-5 h-5 text-indigo-600" />
                    Export Terminal Log
                </button>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
                {[
                    { label: 'Total Positions', value: summary?.jobs.total || 0, color: 'text-blue-600', bg: 'bg-blue-600/5' },
                    { label: 'Live Roles', value: summary?.jobs.active || 0, color: 'text-indigo-600', bg: 'bg-indigo-600/5' },
                    { label: 'Applicants', value: summary?.candidates.total || 0, color: 'text-purple-600', bg: 'bg-purple-600/5' },
                    { label: 'Vetted Assets', value: summary?.interviews.completed || 0, color: 'text-green-600', bg: 'bg-green-600/5' }
                ].map((stat) => (
                    <div key={stat.label} className={`card shadow-2xl border-none ${stat.bg} p-8 relative overflow-hidden group`}>
                        <div className="absolute top-0 right-0 w-24 h-24 bg-current opacity-[0.03] rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
                        <p className={`text-6xl font-black tracking-tighter ${stat.color}`}>{stat.value}</p>
                        <p className="opacity-40 text-[9px] font-black uppercase tracking-[0.2em] mt-4">{stat.label}</p>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                {/* Visual Funnel */}
                <div className="lg:col-span-2 card shadow-2xl p-10 relative overflow-hidden bg-slate-500/[0.02] border-none">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/5 rounded-bl-full -mr-10 -mt-10"></div>
                    <div className="flex items-center justify-between mb-12">
                        <h3 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-30">Deployment Funnel</h3>
                        <span className="text-[9px] font-black opacity-20 uppercase tracking-[0.2em] italic">Real-time Telemetry</span>
                    </div>
                    <div className="space-y-10">
                        {[
                            { label: 'Sourcing', key: 'SOURCING', color: 'bg-slate-400' },
                            { label: 'Screening', key: 'SCREENING', color: 'bg-blue-600' },
                            { label: 'AI Vetting', key: 'AI_INTERVIEW', color: 'bg-indigo-600' },
                            { label: 'Final Interview', key: 'MANUAL_INTERVIEW', color: 'bg-purple-600' },
                            { label: 'Hired', key: 'SELECTED', color: 'bg-green-600' }
                        ].map((stage, i) => {
                            const count = summary?.candidates.byStage?.[stage.key] || 0;
                            const total = summary?.candidates.total || 1;
                            const percentage = Math.round((count / total) * 100);

                            return (
                                <div key={stage.key} className="relative group">
                                    <div className="flex items-end justify-between mb-4">
                                        <span className="text-[10px] font-black uppercase tracking-widest opacity-40 group-hover:opacity-100 transition-opacity">{stage.label}</span>
                                        <div className="text-right flex items-baseline gap-2">
                                            <span className="text-2xl font-black tracking-tighter" style={{ color: 'var(--text)' }}>{count}</span>
                                            <span className="opacity-20 text-[9px] font-black uppercase tracking-widest">{percentage}%</span>
                                        </div>
                                    </div>
                                    <div className="h-3 bg-slate-500/5 rounded-full overflow-hidden shadow-inner p-0.5">
                                        <div
                                            className={`h-full ${stage.color} rounded-full transition-all duration-[1500ms] shadow-2xl`}
                                            style={{ width: `${Math.max(percentage, 5)}%`, opacity: 0.6 + (i * 0.1) }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Detailed Analytics */}
                <div className="space-y-10">
                    <div className="card shadow-2xl p-10 bg-slate-500/[0.02] border-none">
                        <h3 className="text-[10px] font-black uppercase mb-10 tracking-[0.3em] opacity-30">Core Metrics</h3>
                        <div className="space-y-3">
                            <div className="flex justify-between items-center p-5 rounded-2xl bg-slate-500/[0.03] border border-transparent hover:border-slate-500/10 transition-all group">
                                <span className="text-[9px] font-black opacity-30 uppercase tracking-[0.2em] group-hover:opacity-100 transition-opacity">Acceptance Frequency</span>
                                <span className="text-green-600 font-black text-xs tracking-widest">84.2%</span>
                            </div>
                            <div className="flex justify-between items-center p-5 rounded-2xl bg-slate-500/[0.03] border border-transparent hover:border-slate-500/10 transition-all group">
                                <span className="text-[9px] font-black opacity-30 uppercase tracking-[0.2em] group-hover:opacity-100 transition-opacity">Cycle Average</span>
                                <span className="font-black text-xs tracking-widest" style={{ color: 'var(--text)' }}>12.4 DAYS</span>
                            </div>
                            <div className="flex justify-between items-center p-5 rounded-2xl bg-slate-500/[0.03] border border-transparent hover:border-slate-500/10 transition-all group">
                                <span className="text-[9px] font-black opacity-30 uppercase tracking-[0.2em] group-hover:opacity-100 transition-opacity">Neural Reliability</span>
                                <span className="text-blue-600 font-black text-xs tracking-widest">92.0%</span>
                            </div>
                        </div>
                    </div>

                    <div className="card shadow-2xl p-10 bg-blue-600/[0.03] border-none relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-1 bg-blue-600/20"></div>
                        <div className="flex items-center gap-4 mb-6">
                            <div className="w-10 h-10 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-600">
                                <Brain className="w-5 h-5 animate-pulse" />
                            </div>
                            <h3 className="text-[10px] font-black text-blue-600 uppercase tracking-[0.3em]">Synapse Insight</h3>
                        </div>
                        <p className="text-xs font-bold leading-relaxed opacity-60 italic" style={{ color: 'var(--text)' }}>
                            "Potential friction detected within **AI Vetting Phase**. Behavioral analysis suggests candidate exhaustion or high complexity thresholds. Recommended: Recalibrate technical spectrum."
                        </p>
                    </div>
                </div>
            </div>

            {/* Role-based Performance */}
            <div className="mt-12 card shadow-2xl p-10 bg-slate-500/[0.02] border-none">
                <h2 className="text-[10px] font-black uppercase mb-12 tracking-[0.3em] opacity-30 flex items-center gap-4">
                    Role-based Vector Analysis
                    <div className="h-px flex-1 bg-slate-500/5"></div>
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {jobs.map((job) => (
                        <Link
                            key={job._id}
                            href={`/reports/${job._id}`}
                            className="p-8 rounded-3xl bg-slate-500/[0.03] border border-transparent hover:border-blue-600/10 hover:bg-blue-600/[0.05] transition-all group flex items-start justify-between relative overflow-hidden"
                        >
                            <div className="absolute top-0 right-0 w-1 h-full bg-blue-600 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                            <div>
                                <h4 className="font-black group-hover:text-blue-600 transition-colors uppercase text-sm tracking-tight mb-4" style={{ color: 'var(--text)' }}>{job.title}</h4>
                                <div className="flex items-center gap-3">
                                    <span className={`text-[8px] font-black px-2 py-1 rounded uppercase tracking-[0.1em] ${job.status === 'ACTIVE' ? 'bg-green-600 text-white' : 'bg-slate-500/20 text-slate-500'}`}>{job.status}</span>
                                    <span className="text-[9px] font-black opacity-20 uppercase tracking-widest">{job.industry}</span>
                                </div>
                            </div>
                            <div className="p-3 rounded-2xl bg-white/5 opacity-0 group-hover:opacity-100 transition-all translate-x-4 group-hover:translate-x-0">
                                <BarChart2 className="w-5 h-5 text-blue-600" />
                            </div>
                        </Link>
                    ))}
                </div>
            </div>
        </div>
    );
}
