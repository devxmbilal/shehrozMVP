'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Building2, Users, Briefcase, FileText, DollarSign, TrendingUp, ArrowUpRight, Plus, RefreshCw } from 'lucide-react';
import { API_URL } from '@/lib/api';

interface DashboardStats {
    companies: { total: number; active: number; inactive: number };
    users: number;
    jobs: number;
    candidates: number;
    interviews: number;
    mrr: number;
    companiesByPlan: Record<string, number>;
}

interface RecentCompany {
    _id: string;
    name: string;
    email: string;
    subscriptionPlan: string;
    isActive: boolean;
    createdAt: string;
}

export default function SuperAdminDashboard() {
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [recentCompanies, setRecentCompanies] = useState<RecentCompany[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchData = async () => {
        try {
            const token = localStorage.getItem('superAdminToken');
            const res = await fetch(`${API_URL}/super-admin/dashboard`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            if (!res.ok) {
                // API doesn't exist yet, use mock data
                console.warn('Super admin dashboard API not available, using defaults');
                setStats({
                    companies: { total: 1, active: 1, inactive: 0 },
                    users: 4,
                    jobs: 4,
                    candidates: 6,
                    interviews: 3,
                    mrr: 0,
                    companiesByPlan: { FREE_TRIAL: 1 }
                });
                setRecentCompanies([]);
                return;
            }

            const data = await res.json();
            setStats(data.stats);
            setRecentCompanies(data.recentCompanies || []);
        } catch (error) {
            console.error('Failed to fetch dashboard:', error);
            // Fallback to prevent crash
            setStats({
                companies: { total: 0, active: 0, inactive: 0 },
                users: 0,
                jobs: 0,
                candidates: 0,
                interviews: 0,
                mrr: 0,
                companiesByPlan: {}
            });
            setRecentCompanies([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600"></div>
            </div>
        );
    }

    const planColors: Record<string, string> = {
        FREE_TRIAL: 'text-slate-500 bg-slate-500/10',
        STARTER: 'text-blue-600 bg-blue-600/10',
        PRO: 'text-purple-600 bg-purple-600/10',
        ENTERPRISE: 'text-orange-600 bg-orange-600/10',
    };

    return (
        <div className="animate-fadeIn max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 mb-12">
                <div>
                    <h1 className="text-5xl font-black uppercase tracking-tighter" style={{ color: 'var(--text)' }}>
                        Command <span className="text-red-600">Center</span>
                    </h1>
                    <p className="opacity-40 mt-2 font-black uppercase text-[10px] tracking-[0.3em]">Platform-wide operational telemetry</p>
                </div>
                <div className="flex gap-4">
                    <button
                        onClick={fetchData}
                        className="p-3 px-6 rounded-xl bg-slate-500/5 hover:bg-slate-500/10 border border-slate-500/10 transition-all flex items-center gap-3 text-[10px] font-black uppercase tracking-widest"
                    >
                        <RefreshCw className="w-4 h-4" />
                        Refresh
                    </button>
                    <Link
                        href="/super-admin/companies/new"
                        className="p-3 px-6 rounded-xl bg-red-600 text-white shadow-xl shadow-red-600/20 font-black uppercase text-[10px] tracking-widest flex items-center gap-3 hover:scale-105 transition-transform"
                    >
                        <Plus className="w-4 h-4" />
                        New Organization
                    </Link>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6 mb-12">
                {[
                    { label: 'Organizations', value: stats?.companies.total || 0, icon: Building2, color: 'text-red-600', bg: 'bg-red-600/5' },
                    { label: 'Active', value: stats?.companies.active || 0, icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-600/5' },
                    { label: 'Users', value: stats?.users || 0, icon: Users, color: 'text-blue-600', bg: 'bg-blue-600/5' },
                    { label: 'Jobs', value: stats?.jobs || 0, icon: Briefcase, color: 'text-purple-600', bg: 'bg-purple-600/5' },
                    { label: 'Candidates', value: stats?.candidates || 0, icon: FileText, color: 'text-indigo-600', bg: 'bg-indigo-600/5' },
                    { label: 'MRR', value: `$${stats?.mrr || 0}`, icon: DollarSign, color: 'text-orange-600', bg: 'bg-orange-600/5' },
                ].map((stat) => (
                    <div key={stat.label} className={`card shadow-xl p-6 ${stat.bg} border-none relative overflow-hidden group`}>
                        <stat.icon className={`w-8 h-8 ${stat.color} mb-4 opacity-60`} />
                        <p className={`text-3xl font-black ${stat.color}`}>{stat.value}</p>
                        <p className="text-[9px] font-black uppercase tracking-[0.2em] opacity-40 mt-2">{stat.label}</p>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                {/* Plans Distribution */}
                <div className="card shadow-2xl p-8 bg-slate-500/[0.02] border-none">
                    <h2 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-30 mb-8">Subscription Distribution</h2>
                    <div className="space-y-4">
                        {['FREE_TRIAL', 'STARTER', 'PRO', 'ENTERPRISE'].map((plan) => {
                            const count = stats?.companiesByPlan?.[plan] || 0;
                            const total = stats?.companies.total || 1;
                            const percentage = Math.round((count / total) * 100);
                            return (
                                <div key={plan} className="group">
                                    <div className="flex justify-between items-center mb-2">
                                        <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded ${planColors[plan]}`}>
                                            {plan.replace('_', ' ')}
                                        </span>
                                        <span className="font-black text-sm" style={{ color: 'var(--text)' }}>{count}</span>
                                    </div>
                                    <div className="h-2 bg-slate-500/10 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-red-600/60 rounded-full transition-all duration-1000"
                                            style={{ width: `${Math.max(percentage, 5)}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Recent Companies */}
                <div className="lg:col-span-2 card shadow-2xl p-8 bg-slate-500/[0.02] border-none">
                    <div className="flex items-center justify-between mb-8">
                        <h2 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-30">Recent Organizations</h2>
                        <Link href="/super-admin/companies" className="text-[9px] font-black uppercase tracking-widest text-red-600 hover:underline flex items-center gap-1">
                            View All <ArrowUpRight className="w-3 h-3" />
                        </Link>
                    </div>
                    <div className="space-y-4">
                        {recentCompanies.length === 0 ? (
                            <p className="text-center py-12 opacity-30 font-black uppercase text-[10px] tracking-widest italic">No organizations yet</p>
                        ) : (
                            recentCompanies.map((company) => (
                                <Link
                                    key={company._id}
                                    href={`/super-admin/companies/${company._id}`}
                                    className="block p-5 rounded-2xl bg-slate-500/[0.03] hover:bg-red-600/[0.05] border border-transparent hover:border-red-600/10 transition-all group"
                                >
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="font-black text-sm uppercase tracking-tight group-hover:text-red-600 transition-colors" style={{ color: 'var(--text)' }}>
                                                {company.name}
                                            </p>
                                            <p className="text-[10px] font-bold opacity-40 mt-1">{company.email}</p>
                                        </div>
                                        <div className="text-right">
                                            <span className={`text-[8px] font-black px-2 py-1 rounded uppercase tracking-widest ${planColors[company.subscriptionPlan]}`}>
                                                {company.subscriptionPlan.replace('_', ' ')}
                                            </span>
                                            <p className="text-[9px] font-bold opacity-30 mt-2">
                                                {new Date(company.createdAt).toLocaleDateString()}
                                            </p>
                                        </div>
                                    </div>
                                </Link>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
