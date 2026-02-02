'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { FileText, Video, Clock, CheckCircle, XCircle, AlertCircle, Briefcase, ArrowRight, Sparkles, Zap } from 'lucide-react';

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

interface Assessment {
    _id: string;
    status: string;
    job: {
        _id: string;
        title: string;
    };
}

export default function CandidateDashboard() {
    const router = useRouter();
    const [applications, setApplications] = useState<Application[]>([]);
    const [interviews, setInterviews] = useState<Interview[]>([]);
    const [assessments, setAssessments] = useState<Assessment[]>([]);
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<any>(null);
    const [pendingAssessment, setPendingAssessment] = useState<Assessment | null>(null);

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
            const [appsRes, interviewsRes, assessmentsRes] = await Promise.all([
                fetch(`${process.env.NEXT_PUBLIC_API_URL}/candidate/applications`, {
                    headers: { Authorization: `Bearer ${token}` },
                }),
                fetch(`${process.env.NEXT_PUBLIC_API_URL}/candidate/interviews`, {
                    headers: { Authorization: `Bearer ${token}` },
                }),
                fetch(`${process.env.NEXT_PUBLIC_API_URL}/candidate/assessments`, {
                    headers: { Authorization: `Bearer ${token}` },
                }),
            ]);

            const [appsData, interviewsData, assessmentsData] = await Promise.all([
                appsRes.json(),
                interviewsRes.json(),
                assessmentsRes.json(),
            ]);

            setApplications(appsData.applications || []);
            setInterviews(interviewsData.interviews || []);
            setAssessments(assessmentsData.assessments || []);

            // Check for pending assessments that need immediate attention
            const pendingTests = (assessmentsData.assessments || []).filter(
                (a: Assessment) => a.status === 'ROUND1_IN_PROGRESS' || a.status === 'ROUND2_IN_PROGRESS'
            );

            if (pendingTests.length > 0) {
                setPendingAssessment(pendingTests[0]);
            }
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

            {/* 🚨 PENDING ASSESSMENT ALERT - Initialize Protocol */}
            {pendingAssessment && (
                <div className="mb-12 relative overflow-hidden group">
                    {/* Animated background pulse */}
                    <div className="absolute inset-0 bg-gradient-to-r from-purple-600/30 via-indigo-600/30 to-blue-600/30 rounded-3xl animate-pulse"></div>

                    <div className="relative p-8 rounded-3xl bg-gradient-to-r from-purple-900/90 via-indigo-900/90 to-blue-900/90 border-2 border-purple-500/50 shadow-2xl shadow-purple-600/30">
                        {/* Decorative elements */}
                        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-purple-500/20 to-transparent rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                        <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-tr from-blue-500/20 to-transparent rounded-full blur-3xl translate-y-1/2 -translate-x-1/2"></div>

                        <div className="relative z-10 flex flex-col md:flex-row items-center gap-8">
                            {/* Icon */}
                            <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shadow-2xl shadow-purple-600/50 shrink-0 relative">
                                <Zap className="w-12 h-12 text-white" />
                                <div className="absolute -top-1 -right-1 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center animate-bounce">
                                    <span className="text-white text-xs font-black">!</span>
                                </div>
                            </div>

                            {/* Content */}
                            <div className="flex-1 text-center md:text-left">
                                <div className="flex items-center gap-3 justify-center md:justify-start mb-2">
                                    <span className="px-3 py-1 bg-red-500/20 text-red-400 rounded-full text-[9px] font-black uppercase tracking-widest animate-pulse">
                                        ⚡ Action Required
                                    </span>
                                </div>
                                <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight text-white mb-2">
                                    Initialize Protocol
                                </h2>
                                <p className="text-purple-200/80 text-sm max-w-xl leading-relaxed">
                                    Your application for <span className="text-white font-bold">{pendingAssessment.job?.title || 'this position'}</span> has been approved!
                                    Complete your AI Assessment now to proceed to the next stage.
                                </p>

                                <div className="flex flex-wrap gap-4 mt-6 justify-center md:justify-start">
                                    <button
                                        onClick={() => router.push(`/portal/interviews/${pendingAssessment._id}`)}
                                        className="px-8 py-4 rounded-2xl bg-gradient-to-r from-purple-500 via-indigo-500 to-blue-500 text-white font-black uppercase text-sm tracking-widest shadow-2xl shadow-purple-600/40 hover:shadow-purple-600/60 hover:scale-105 transition-all flex items-center gap-3 group"
                                    >
                                        <Sparkles className="w-5 h-5 group-hover:animate-spin" />
                                        Start Assessment Now
                                        <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                                    </button>
                                    <div className="flex items-center gap-2 text-purple-300/60 text-xs font-bold">
                                        <Clock className="w-4 h-4" />
                                        <span>15 min time limit</span>
                                    </div>
                                </div>
                            </div>

                            {/* Status indicator */}
                            <div className="hidden lg:flex flex-col items-center gap-2 shrink-0">
                                <div className="w-20 h-20 rounded-full border-4 border-purple-500/30 flex items-center justify-center relative">
                                    <div className="absolute inset-0 rounded-full border-4 border-t-purple-400 animate-spin"></div>
                                    <span className="text-2xl font-black text-white">AI</span>
                                </div>
                                <span className="text-[9px] font-black uppercase tracking-widest text-purple-400">Assessment Ready</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Rejected Applications - Better Luck Next Time */}
            {applications.filter(a => a.stage === 'REJECTED').length > 0 && (
                <div className="mb-12 p-8 rounded-3xl bg-gradient-to-r from-rose-500/10 via-orange-500/10 to-amber-500/10 border-2 border-dashed border-rose-300/50 dark:border-rose-700/50 relative overflow-hidden">
                    {/* Decorative background */}
                    <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br from-rose-500/20 to-orange-500/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>

                    <div className="relative z-10 flex flex-col md:flex-row items-center gap-6">
                        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-rose-500 to-orange-500 flex items-center justify-center shadow-2xl shadow-rose-500/30 shrink-0">
                            <span className="text-4xl">💪</span>
                        </div>
                        <div className="flex-1 text-center md:text-left">
                            <h2 className="text-2xl font-black uppercase tracking-tight bg-gradient-to-r from-rose-600 to-orange-600 bg-clip-text text-transparent mb-2">
                                Better Luck Next Time!
                            </h2>
                            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
                                We appreciate your interest! While this opportunity wasn't the right fit,
                                don't give up — your perfect role is out there. Keep applying and improving your skills! 🚀
                            </p>
                            <div className="flex flex-wrap gap-3 mt-4 justify-center md:justify-start">
                                <Link href="/portal/jobs" className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 text-white text-xs font-black uppercase tracking-widest hover:shadow-xl hover:shadow-rose-500/30 transition-all hover:scale-105">
                                    Explore More Jobs
                                </Link>
                                <Link href="/portal/profile" className="px-5 py-2.5 rounded-xl bg-white dark:bg-slate-800 text-slate-700 dark:text-white text-xs font-black uppercase tracking-widest border border-slate-200 dark:border-slate-700 hover:border-rose-300 transition-all">
                                    Update Your Profile
                                </Link>
                            </div>
                        </div>
                        <div className="text-center shrink-0">
                            <p className="text-5xl font-black text-rose-500">{applications.filter(a => a.stage === 'REJECTED').length}</p>
                            <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mt-1">Applications</p>
                        </div>
                    </div>
                </div>
            )}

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
