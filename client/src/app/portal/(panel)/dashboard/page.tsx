'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FileText, Video, Clock, CheckCircle, XCircle, AlertCircle, Briefcase, ArrowRight } from 'lucide-react';

interface Application {
    _id: string;
    name: string;
    stage: string;
    createdAt: string;
    job: {
        _id: string;
        title: string;
    };
    company: {
        name: string;
        logo?: string;
    };
}

interface Interview {
    _id: string;
    status: string;
    scheduledAt?: string;
    candidate: {
        job: {
            title: string;
        };
    };
    company: {
        name: string;
    };
}

export default function CandidateDashboard() {
    const [applications, setApplications] = useState<Application[]>([]);
    const [interviews, setInterviews] = useState<Interview[]>([]);
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<any>(null);

    useEffect(() => {
        const userData = localStorage.getItem('candidateUser');
        if (userData) {
            setUser(JSON.parse(userData));
        }
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const token = localStorage.getItem('candidateToken');
            const [appsRes, interviewsRes] = await Promise.all([
                fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/candidate/applications`, {
                    headers: { Authorization: `Bearer ${token}` },
                }),
                fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/candidate/interviews`, {
                    headers: { Authorization: `Bearer ${token}` },
                }),
            ]);

            const [appsData, interviewsData] = await Promise.all([
                appsRes.json(),
                interviewsRes.json(),
            ]);

            setApplications(appsData.applications || []);
            setInterviews(interviewsData.interviews || []);
        } catch (error) {
            console.error('Failed to fetch data:', error);
        } finally {
            setLoading(false);
        }
    };

    const stageColors: Record<string, string> = {
        SOURCING: 'text-slate-500 bg-slate-500/10',
        SCREENING: 'text-blue-600 bg-blue-600/10',
        AI_INTERVIEW: 'text-purple-600 bg-purple-600/10',
        MANUAL_INTERVIEW: 'text-indigo-600 bg-indigo-600/10',
        SELECTED: 'text-green-600 bg-green-600/10',
        REJECTED: 'text-red-600 bg-red-600/10',
    };

    const stageIcons: Record<string, any> = {
        SOURCING: Clock,
        SCREENING: AlertCircle,
        AI_INTERVIEW: Video,
        MANUAL_INTERVIEW: Video,
        SELECTED: CheckCircle,
        REJECTED: XCircle,
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="animate-fadeIn max-w-6xl mx-auto">
            {/* Header */}
            <div className="mb-12">
                <h1 className="text-5xl font-black uppercase tracking-tighter" style={{ color: 'var(--text)' }}>
                    Welcome, <span className="text-blue-600">{user?.name?.split(' ')[0]}</span>
                </h1>
                <p className="opacity-40 mt-2 font-black uppercase text-[10px] tracking-[0.3em]">Track your job applications and interviews</p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12">
                <div className="card shadow-xl p-6 bg-blue-600/5 border-none">
                    <FileText className="w-8 h-8 text-blue-600 mb-4" />
                    <p className="text-4xl font-black text-blue-600">{applications.length}</p>
                    <p className="text-[9px] font-black uppercase tracking-[0.2em] opacity-40 mt-2">Applications</p>
                </div>
                <div className="card shadow-xl p-6 bg-purple-600/5 border-none">
                    <Video className="w-8 h-8 text-purple-600 mb-4" />
                    <p className="text-4xl font-black text-purple-600">{interviews.filter(i => i.status === 'PENDING').length}</p>
                    <p className="text-[9px] font-black uppercase tracking-[0.2em] opacity-40 mt-2">Pending Interviews</p>
                </div>
                <div className="card shadow-xl p-6 bg-green-600/5 border-none">
                    <CheckCircle className="w-8 h-8 text-green-600 mb-4" />
                    <p className="text-4xl font-black text-green-600">{applications.filter(a => a.stage === 'SELECTED').length}</p>
                    <p className="text-[9px] font-black uppercase tracking-[0.2em] opacity-40 mt-2">Offers</p>
                </div>
                <div className="card shadow-xl p-6 bg-indigo-600/5 border-none">
                    <Clock className="w-8 h-8 text-indigo-600 mb-4" />
                    <p className="text-4xl font-black text-indigo-600">{applications.filter(a => a.stage === 'AI_INTERVIEW').length}</p>
                    <p className="text-[9px] font-black uppercase tracking-[0.2em] opacity-40 mt-2">In Review</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                {/* Recent Applications */}
                <div className="card shadow-2xl p-8 bg-slate-500/[0.02] border-none">
                    <div className="flex items-center justify-between mb-8">
                        <h2 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-30">Recent Applications</h2>
                        <Link href="/portal/applications" className="text-[9px] font-black uppercase tracking-widest text-blue-600 hover:underline flex items-center gap-1">
                            View All <ArrowRight className="w-3 h-3" />
                        </Link>
                    </div>

                    {applications.length === 0 ? (
                        <div className="text-center py-12">
                            <Briefcase className="w-12 h-12 mx-auto mb-4 opacity-20" />
                            <p className="opacity-30 font-black uppercase text-[10px] tracking-widest italic mb-6">No applications yet</p>
                            <Link href="/portal/jobs" className="btn btn-primary inline-flex">
                                Browse Jobs
                            </Link>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {applications.slice(0, 5).map((app) => {
                                const StageIcon = stageIcons[app.stage] || Clock;
                                return (
                                    <Link
                                        key={app._id}
                                        href={`/portal/applications/${app._id}`}
                                        className="block p-5 rounded-2xl bg-slate-500/[0.03] hover:bg-blue-600/[0.05] border border-transparent hover:border-blue-600/10 transition-all group"
                                    >
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="font-black text-sm group-hover:text-blue-600 transition-colors" style={{ color: 'var(--text)' }}>
                                                    {app.job?.title || 'Job'}
                                                </p>
                                                <p className="text-[10px] font-bold opacity-40 mt-1">{app.company?.name}</p>
                                            </div>
                                            <span className={`text-[8px] font-black px-2 py-1 rounded uppercase tracking-widest flex items-center gap-1.5 ${stageColors[app.stage]}`}>
                                                <StageIcon className="w-3 h-3" />
                                                {app.stage.replace('_', ' ')}
                                            </span>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Upcoming Interviews */}
                <div className="card shadow-2xl p-8 bg-slate-500/[0.02] border-none">
                    <div className="flex items-center justify-between mb-8">
                        <h2 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-30">Upcoming Interviews</h2>
                        <Link href="/portal/interviews" className="text-[9px] font-black uppercase tracking-widest text-blue-600 hover:underline flex items-center gap-1">
                            View All <ArrowRight className="w-3 h-3" />
                        </Link>
                    </div>

                    {interviews.length === 0 ? (
                        <div className="text-center py-12">
                            <Video className="w-12 h-12 mx-auto mb-4 opacity-20" />
                            <p className="opacity-30 font-black uppercase text-[10px] tracking-widest italic">No interviews scheduled</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {interviews.slice(0, 5).map((interview) => (
                                <div
                                    key={interview._id}
                                    className="p-5 rounded-2xl bg-purple-600/[0.03] border border-purple-600/10"
                                >
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="font-black text-sm" style={{ color: 'var(--text)' }}>
                                                {interview.candidate?.job?.title || 'Interview'}
                                            </p>
                                            <p className="text-[10px] font-bold opacity-40 mt-1">{interview.company?.name}</p>
                                        </div>
                                        <span className={`text-[8px] font-black px-2 py-1 rounded uppercase tracking-widest ${interview.status === 'PENDING' ? 'bg-yellow-600/10 text-yellow-600' : 'bg-green-600/10 text-green-600'
                                            }`}>
                                            {interview.status}
                                        </span>
                                    </div>
                                    {interview.scheduledAt && (
                                        <p className="text-[10px] font-bold mt-3 text-purple-600">
                                            📅 {new Date(interview.scheduledAt).toLocaleString()}
                                        </p>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Quick Actions */}
            <div className="mt-12 p-8 rounded-3xl bg-gradient-to-r from-blue-600/10 to-purple-600/10 border border-blue-600/20">
                <h2 className="text-lg font-black uppercase tracking-tight mb-6" style={{ color: 'var(--text)' }}>Quick Actions</h2>
                <div className="flex flex-wrap gap-4">
                    <Link href="/portal/jobs" className="btn btn-primary">
                        <Briefcase className="w-4 h-4" />
                        Browse Open Positions
                    </Link>
                    <Link href="/portal/profile" className="btn btn-secondary">
                        <FileText className="w-4 h-4" />
                        Update Resume
                    </Link>
                </div>
            </div>
        </div>
    );
}
