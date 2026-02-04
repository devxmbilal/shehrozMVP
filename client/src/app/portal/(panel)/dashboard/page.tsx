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
    const [pendingAssessment, setPendingAssessment] = useState<any>(null);
    const [perfScore, setPerfScore] = useState<number | null>(null);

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

            const apps = appsData.applications || [];
            const intrvs = interviewsData.interviews || [];
            const assmnts = assessmentsData.assessments || [];

            setApplications(apps);
            setInterviews(intrvs);
            setAssessments(assmnts);

            // Calculate Performance Score
            const completedAssessments = assmnts.filter((a: any) => a.round1?.completedAt);
            if (completedAssessments.length > 0) {
                const totalScore = completedAssessments.reduce((acc: number, curr: any) => acc + (curr.round1.percentage || 0), 0);
                setPerfScore(Math.round(totalScore / completedAssessments.length));
            }

            // Check for pending assessments
            const pendingTests = assmnts.filter(
                (a: any) => a.status === 'ROUND1_IN_PROGRESS' || a.status === 'ROUND2_IN_PROGRESS'
            );

            if (pendingTests.length > 0) {
                // Fetch full assessment to get questions preview
                const fullRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/candidate/assessments/${pendingTests[0]._id}`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                const fullData = await fullRes.json();
                setPendingAssessment(fullData.assessment);
            }
        } catch (error) {
            console.error('Failed to fetch data:', error);
        } finally {
            setLoading(false);
        }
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
            {/* Minimal Header */}
            <div className="mb-12 flex items-end justify-between">
                <div>
                    <h1 className="text-6xl font-black uppercase tracking-tighter leading-none" style={{ color: 'var(--text)' }}>
                        Performance <span className="text-blue-600">Matrix</span>
                    </h1>
                    <p className="opacity-40 mt-3 font-black uppercase text-[10px] tracking-[0.4em]">Candidate Protocol f9-x72</p>
                </div>
                <div className="text-right hidden md:block">
                    <p className="text-[10px] font-black uppercase tracking-widest opacity-30 mb-1">Authenticated As</p>
                    <p className="font-black text-sm text-blue-600 uppercase">{user?.name}</p>
                </div>
            </div>

            {/* Main Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">

                {/* Left Column: Stats & Performance */}
                <div className="lg:col-span-4 space-y-8">
                    {/* Score Card */}
                    <div className="card shadow-2xl p-8 bg-gradient-to-br from-blue-600 to-indigo-700 border-none relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                        <div className="relative z-10">
                            <p className="text-[10px] font-black uppercase tracking-widest text-white/60 mb-8">Performance Score</p>
                            <div className="flex items-baseline gap-2">
                                <span className="text-7xl font-black text-white">{perfScore || '--'}</span>
                                <span className="text-xl font-bold text-white/40">%</span>
                            </div>
                            <div className="mt-8 h-1.5 bg-white/10 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-white transition-all duration-1000"
                                    style={{ width: `${perfScore || 0}%` }}
                                />
                            </div>
                            <p className="text-[9px] font-bold text-white/50 mt-4 uppercase tracking-widest">
                                {perfScore ? 'Protocol Efficiency: Verified' : 'Awaiting Assessment Data'}
                            </p>
                        </div>
                    </div>

                    {/* Quick Stats */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="card p-5 bg-slate-500/[0.03] border-none">
                            <p className="text-[8px] font-black uppercase tracking-widest opacity-40 mb-2">Interviews</p>
                            <p className="text-2xl font-black" style={{ color: 'var(--text)' }}>{interviews.length}</p>
                        </div>
                        <div className="card p-5 bg-slate-500/[0.03] border-none">
                            <p className="text-[8px] font-black uppercase tracking-widest opacity-40 mb-2">Applications</p>
                            <p className="text-2xl font-black" style={{ color: 'var(--text)' }}>{applications.length}</p>
                        </div>
                    </div>

                    {/* Status Badge */}
                    <div className="card p-6 bg-slate-500/[0.03] border-none flex items-center justify-between">
                        <div>
                            <p className="text-[8px] font-black uppercase tracking-widest opacity-40 mb-1">Account Status</p>
                            <p className="text-xs font-black text-green-500 uppercase">Active Profile</p>
                        </div>
                        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                    </div>
                </div>

                {/* Right Column: Interview Protocol */}
                <div className="lg:col-span-8">
                    {pendingAssessment ? (
                        <div className="card shadow-2xl p-0 border-none bg-slate-500/[0.02] overflow-hidden">
                            <div className="p-8 border-b border-white/5 bg-gradient-to-r from-purple-600/5 to-blue-600/5">
                                <div className="flex items-center justify-between mb-4">
                                    <span className="px-3 py-1 bg-purple-600/10 text-purple-600 rounded-full text-[9px] font-black uppercase tracking-widest animate-pulse">
                                        ⚡ Interview Phase Active
                                    </span>
                                    <span className="text-[10px] font-black uppercase tracking-widest opacity-30 flex items-center gap-2">
                                        <Clock className="w-3 h-3" />
                                        15:00 Time Limit
                                    </span>
                                </div>
                                <h2 className="text-3xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>
                                    {pendingAssessment.job?.title}
                                </h2>
                                <p className="text-sm opacity-40 mt-1 uppercase font-bold tracking-wider">Protocol Initialization Required</p>
                            </div>

                            <div className="p-8">
                                <h3 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-30 mb-6">Preview: Interview Questions</h3>
                                <div className="space-y-4 mb-10">
                                    {pendingAssessment.round1?.questions?.slice(0, 3).map((q: any, i: number) => (
                                        <div key={i} className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 flex items-start gap-4 group hover:bg-white/[0.04] transition-all">
                                            <span className="text-xs font-black text-blue-600/40">0{i + 1}</span>
                                            <p className="text-sm font-medium opacity-70 leading-relaxed">{q.question}</p>
                                        </div>
                                    ))}
                                    {pendingAssessment.round1?.questions?.length > 3 && (
                                        <p className="text-center text-[9px] font-black uppercase tracking-widest opacity-20">
                                            + {pendingAssessment.round1.questions.length - 3} more questions in the full assessment
                                        </p>
                                    )}
                                </div>

                                <button
                                    onClick={() => router.push(`/portal/interviews/${pendingAssessment._id}`)}
                                    className="w-full py-6 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white font-black uppercase text-sm tracking-[0.2em] shadow-2xl shadow-blue-600/30 hover:shadow-blue-600/50 hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-4 group"
                                >
                                    <Zap className="w-5 h-5 group-hover:animate-pulse" />
                                    Start Interview Protocol
                                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="card shadow-2xl p-12 bg-slate-500/[0.02] border-none text-center flex flex-col items-center justify-center min-h-[400px]">
                            <div className="w-20 h-20 rounded-3xl bg-slate-500/5 flex items-center justify-center mb-6">
                                <CheckCircle className="w-10 h-10 opacity-20" />
                            </div>
                            <h2 className="text-2xl font-black uppercase tracking-tight opacity-40 mb-2">No Active Protocols</h2>
                            <p className="text-sm opacity-30 max-w-xs leading-relaxed uppercase font-bold tracking-widest">
                                Your profile is currently being reviewed. You will be notified when the interview phase is initialized.
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Footer / Meta */}
            <div className="mt-16 pt-8 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-6 opacity-30">
                <p className="text-[9px] font-black uppercase tracking-[0.3em]">SAHROS // System.id.901-xa</p>
                <div className="flex gap-8">
                    <span className="text-[9px] font-black uppercase tracking-[0.3em]">Security Status: Encrypted</span>
                    <span className="text-[9px] font-black uppercase tracking-[0.3em]">Lat: 51.5074 N // Long: 0.1278 W</span>
                </div>
            </div>
        </div>
    );
}
