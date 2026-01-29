'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FileText, Clock, CheckCircle, XCircle, AlertCircle, Video, Building2 } from 'lucide-react';

interface Application {
    _id: string;
    name: string;
    stage: string;
    createdAt: string;
    job: {
        _id: string;
        title: string;
        description: string;
    };
    company: {
        name: string;
        logo?: string;
    };
}

export default function MyApplicationsPage() {
    const [applications, setApplications] = useState<Application[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchApplications = async () => {
            try {
                const token = localStorage.getItem('candidateToken');
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/candidate/applications`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                const data = await res.json();
                setApplications(data.applications || []);
            } catch (error) {
                console.error('Failed to fetch applications:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchApplications();
    }, []);

    const stageColors: Record<string, string> = {
        SOURCING: 'text-slate-500 bg-slate-500/10 border-slate-500/20',
        SCREENING: 'text-blue-600 bg-blue-600/10 border-blue-600/20',
        AI_INTERVIEW: 'text-purple-600 bg-purple-600/10 border-purple-600/20',
        MANUAL_INTERVIEW: 'text-indigo-600 bg-indigo-600/10 border-indigo-600/20',
        SELECTED: 'text-green-600 bg-green-600/10 border-green-600/20',
        REJECTED: 'text-red-600 bg-red-600/10 border-red-600/20',
    };

    const stageIcons: Record<string, any> = {
        SOURCING: Clock,
        SCREENING: AlertCircle,
        AI_INTERVIEW: Video,
        MANUAL_INTERVIEW: Video,
        SELECTED: CheckCircle,
        REJECTED: XCircle,
    };

    const stageDescriptions: Record<string, string> = {
        SOURCING: 'Application received and under initial review',
        SCREENING: 'Your profile is being evaluated',
        AI_INTERVIEW: 'AI interview scheduled or in progress',
        MANUAL_INTERVIEW: 'Interview with hiring team',
        SELECTED: 'Congratulations! You have been selected',
        REJECTED: 'Application was not successful',
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="animate-fadeIn max-w-4xl mx-auto">
            {/* Header */}
            <div className="mb-12">
                <h1 className="text-5xl font-black uppercase tracking-tighter" style={{ color: 'var(--text)' }}>
                    My <span className="text-blue-600">Applications</span>
                </h1>
                <p className="opacity-40 mt-2 font-black uppercase text-[10px] tracking-[0.3em]">Track your job application progress</p>
            </div>

            {applications.length === 0 ? (
                <div className="card shadow-xl p-16 text-center border-none bg-slate-500/[0.02]">
                    <FileText className="w-16 h-16 mx-auto mb-6 opacity-20" />
                    <p className="opacity-30 font-black uppercase text-[10px] tracking-widest italic mb-6">No applications yet</p>
                    <Link href="/portal/jobs" className="btn btn-primary inline-flex">
                        Browse Jobs
                    </Link>
                </div>
            ) : (
                <div className="space-y-6">
                    {applications.map((app) => {
                        const StageIcon = stageIcons[app.stage] || Clock;
                        return (
                            <Link
                                key={app._id}
                                href={`/portal/applications/${app._id}`}
                                className={`block card shadow-xl p-8 border-none bg-slate-500/[0.02] hover:border-blue-600/20 hover:shadow-2xl transition-all group relative overflow-hidden`}
                            >
                                <div className="absolute top-0 left-0 w-1 h-full transition-colors opacity-0 group-hover:opacity-100 bg-blue-600"></div>

                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                                    <div className="flex items-start gap-4">
                                        <div className="w-14 h-14 rounded-2xl bg-blue-600/10 flex items-center justify-center text-blue-600 flex-shrink-0">
                                            <Building2 className="w-7 h-7" />
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-1">{app.company?.name}</p>
                                            <h3 className="text-xl font-black uppercase tracking-tight group-hover:text-blue-600 transition-colors" style={{ color: 'var(--text)' }}>
                                                {app.job?.title || 'Job Position'}
                                            </h3>
                                            <p className="text-[10px] font-bold opacity-40 mt-2 flex items-center gap-2">
                                                <Clock className="w-3 h-3" />
                                                Applied {new Date(app.createdAt).toLocaleDateString()}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="text-left md:text-right">
                                        <span className={`inline-flex items-center gap-2 text-[9px] font-black px-4 py-2 rounded-xl uppercase tracking-widest border ${stageColors[app.stage]}`}>
                                            <StageIcon className="w-4 h-4" />
                                            {app.stage.replace('_', ' ')}
                                        </span>
                                        <p className="text-[10px] font-bold opacity-40 mt-3 max-w-[200px] md:ml-auto">
                                            {stageDescriptions[app.stage]}
                                        </p>
                                    </div>
                                </div>

                                {/* Progress Bar */}
                                <div className="mt-6">
                                    <div className="flex gap-1">
                                        {['SOURCING', 'SCREENING', 'AI_INTERVIEW', 'SELECTED'].map((stage, i) => {
                                            const stages = ['SOURCING', 'SCREENING', 'AI_INTERVIEW', 'MANUAL_INTERVIEW', 'SELECTED'];
                                            const currentIndex = stages.indexOf(app.stage);
                                            const isActive = stages.indexOf(stage) <= currentIndex && app.stage !== 'REJECTED';
                                            const isRejected = app.stage === 'REJECTED';

                                            return (
                                                <div
                                                    key={stage}
                                                    className={`flex-1 h-1.5 rounded-full transition-all ${isRejected
                                                        ? 'bg-red-600/30'
                                                        : isActive
                                                            ? 'bg-blue-600'
                                                            : 'bg-slate-500/20'
                                                        }`}
                                                />
                                            );
                                        })}
                                    </div>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
