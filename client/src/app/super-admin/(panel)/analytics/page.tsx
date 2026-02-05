'use client';

import { useEffect, useState } from 'react';
import { TrendingUp, Building2, Users, Briefcase, FileText, Calendar } from 'lucide-react';
import { API_URL } from '@/lib/api';

interface Analytics {
    thisMonth: {
        newCompanies: number;
        newUsers: number;
        newJobs: number;
        newCandidates: number;
    };
    trends: {
        companiesOverTime: Array<{ _id: string; count: number }>;
    };
}

export default function AnalyticsPage() {
    const [analytics, setAnalytics] = useState<Analytics | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAnalytics = async () => {
            try {
                const token = localStorage.getItem('superAdminToken');
                const res = await fetch(`${API_URL}/super-admin/analytics`, {
                    headers: { Authorization: `Bearer ${token}` },
                });

                if (!res.ok) {
                    // API not available, use defaults
                    setAnalytics({
                        thisMonth: { newCompanies: 0, newUsers: 0, newJobs: 0, newCandidates: 0 },
                        trends: { companiesOverTime: [] }
                    });
                    return;
                }

                const data = await res.json();
                setAnalytics(data);
            } catch (error) {
                console.error('Failed to fetch analytics:', error);
                setAnalytics({
                    thisMonth: { newCompanies: 0, newUsers: 0, newJobs: 0, newCandidates: 0 },
                    trends: { companiesOverTime: [] }
                });
            } finally {
                setLoading(false);
            }
        };
        fetchAnalytics();
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600"></div>
            </div>
        );
    }

    return (
        <div className="animate-fadeIn max-w-6xl mx-auto">
            {/* Header */}
            <div className="mb-12">
                <h1 className="text-5xl font-black uppercase tracking-tighter" style={{ color: 'var(--text)' }}>
                    Platform <span className="text-red-600">Analytics</span>
                </h1>
                <p className="opacity-40 mt-2 font-black uppercase text-[10px] tracking-[0.3em]">30-day performance metrics</p>
            </div>

            {/* This Month Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12">
                <div className="card shadow-xl p-8 bg-red-600/5 border-none relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-20 h-20 bg-red-600/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
                    <Building2 className="w-8 h-8 text-red-600 mb-4 relative z-10" />
                    <p className="text-4xl font-black text-red-600 relative z-10">{analytics?.thisMonth.newCompanies || 0}</p>
                    <p className="text-[9px] font-black uppercase tracking-[0.2em] opacity-40 mt-2">New Companies</p>
                    <p className="text-[9px] font-bold text-green-600 mt-1">This Month</p>
                </div>
                <div className="card shadow-xl p-8 bg-blue-600/5 border-none relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-20 h-20 bg-blue-600/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
                    <Users className="w-8 h-8 text-blue-600 mb-4 relative z-10" />
                    <p className="text-4xl font-black text-blue-600 relative z-10">{analytics?.thisMonth.newUsers || 0}</p>
                    <p className="text-[9px] font-black uppercase tracking-[0.2em] opacity-40 mt-2">New Users</p>
                    <p className="text-[9px] font-bold text-green-600 mt-1">This Month</p>
                </div>
                <div className="card shadow-xl p-8 bg-purple-600/5 border-none relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-20 h-20 bg-purple-600/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
                    <Briefcase className="w-8 h-8 text-purple-600 mb-4 relative z-10" />
                    <p className="text-4xl font-black text-purple-600 relative z-10">{analytics?.thisMonth.newJobs || 0}</p>
                    <p className="text-[9px] font-black uppercase tracking-[0.2em] opacity-40 mt-2">New Jobs</p>
                    <p className="text-[9px] font-bold text-green-600 mt-1">This Month</p>
                </div>
                <div className="card shadow-xl p-8 bg-indigo-600/5 border-none relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-20 h-20 bg-indigo-600/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
                    <FileText className="w-8 h-8 text-indigo-600 mb-4 relative z-10" />
                    <p className="text-4xl font-black text-indigo-600 relative z-10">{analytics?.thisMonth.newCandidates || 0}</p>
                    <p className="text-[9px] font-black uppercase tracking-[0.2em] opacity-40 mt-2">New Candidates</p>
                    <p className="text-[9px] font-bold text-green-600 mt-1">This Month</p>
                </div>
            </div>

            {/* Companies Over Time Chart */}
            <div className="card shadow-2xl p-10 border-none bg-slate-500/[0.02]">
                <div className="flex items-center gap-4 mb-8">
                    <div className="w-12 h-12 rounded-xl bg-red-600/10 flex items-center justify-center text-red-600">
                        <TrendingUp className="w-6 h-6" />
                    </div>
                    <div>
                        <h2 className="text-lg font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>Company Sign-ups</h2>
                        <p className="text-[9px] font-black uppercase tracking-widest opacity-30">Last 30 days</p>
                    </div>
                </div>

                {analytics?.trends.companiesOverTime && analytics.trends.companiesOverTime.length > 0 ? (
                    <div className="h-64 flex items-end gap-1">
                        {analytics.trends.companiesOverTime.map((day, i) => {
                            const maxCount = Math.max(...analytics.trends.companiesOverTime.map(d => d.count));
                            const height = maxCount > 0 ? (day.count / maxCount) * 100 : 0;
                            return (
                                <div
                                    key={day._id}
                                    className="flex-1 bg-red-600/30 hover:bg-red-600/50 transition-all rounded-t cursor-pointer relative group"
                                    style={{ height: `${Math.max(height, 5)}%` }}
                                    title={`${day._id}: ${day.count} companies`}
                                >
                                    <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[9px] font-bold px-2 py-1 rounded whitespace-nowrap">
                                        {day._id}: {day.count}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="h-64 flex items-center justify-center">
                        <p className="opacity-30 font-black uppercase text-[10px] tracking-widest italic">No data available for this period</p>
                    </div>
                )}

                <div className="flex justify-between mt-4 text-[9px] font-bold opacity-40">
                    <span>30 days ago</span>
                    <span>Today</span>
                </div>
            </div>

            {/* Growth Summary */}
            <div className="mt-10 p-8 rounded-3xl bg-gradient-to-r from-red-600/10 to-orange-600/10 border border-red-600/20">
                <h3 className="text-lg font-black uppercase tracking-tight mb-4" style={{ color: 'var(--text)' }}>Growth Summary</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
                    <div>
                        <p className="text-3xl font-black text-red-600">{analytics?.thisMonth.newCompanies || 0}</p>
                        <p className="text-[9px] font-bold opacity-40 uppercase tracking-widest mt-1">Companies</p>
                    </div>
                    <div>
                        <p className="text-3xl font-black text-blue-600">{analytics?.thisMonth.newUsers || 0}</p>
                        <p className="text-[9px] font-bold opacity-40 uppercase tracking-widest mt-1">Users</p>
                    </div>
                    <div>
                        <p className="text-3xl font-black text-purple-600">{analytics?.thisMonth.newJobs || 0}</p>
                        <p className="text-[9px] font-bold opacity-40 uppercase tracking-widest mt-1">Jobs Posted</p>
                    </div>
                    <div>
                        <p className="text-3xl font-black text-indigo-600">{analytics?.thisMonth.newCandidates || 0}</p>
                        <p className="text-[9px] font-bold opacity-40 uppercase tracking-widest mt-1">Applications</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
