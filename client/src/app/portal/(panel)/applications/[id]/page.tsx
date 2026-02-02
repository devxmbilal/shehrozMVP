'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
    ChevronLeft,
    Building2,
    Clock,
    Briefcase,
    MapPin,
    Calendar,
    FileText,
    CheckCircle,
    Video,
    AlertCircle,
    ArrowRight,
    Sparkles,
    User,
    Mail,
    Phone,
    Globe
} from 'lucide-react';

interface Application {
    _id: string;
    name: string;
    stage: string;
    email?: string;
    phone?: string;
    createdAt: string;
    cvUrl: string;
    job: {
        _id: string;
        title: string;
        description: string;
        location: string;
        seniority: string;
        industry: string;
        salaryRange: string;
    };
    company: {
        name: string;
        logo?: string;
        primaryColor?: string;
    };
}

interface Interview {
    _id: string;
    type: string;
    status: string;
    scheduledAt: string;
    meetingLink?: string;
}

export default function ApplicationDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const [data, setData] = useState<{ application: Application; interview?: Interview } | null>(null);
    const [loading, setLoading] = useState(true);

    const stages = [
        { id: 'SOURCING', label: 'Application Sent', icon: FileText, color: 'blue' },
        { id: 'SCREENING', label: 'Profile Screening', icon: AlertCircle, color: 'blue' },
        { id: 'AI_INTERVIEW', label: 'AI Assessment', icon: Sparkles, color: 'purple' },
        { id: 'MANUAL_INTERVIEW', label: 'Team Interview', icon: Video, color: 'indigo' },
        { id: 'SELECTED', label: 'Hired', icon: CheckCircle, color: 'green' }
    ];

    useEffect(() => {
        const fetchDetails = async () => {
            try {
                const token = localStorage.getItem('candidateToken');
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/candidate/applications/${params.id}`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                const result = await res.json();
                if (result.application) {
                    setData(result);
                } else {
                    router.push('/portal/applications');
                }
            } catch (error) {
                console.error('Failed to fetch details:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchDetails();
    }, [params.id, router]);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
                <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                <p className="font-black uppercase tracking-widest text-[10px] opacity-40">Loading Details...</p>
            </div>
        );
    }

    if (!data) return null;

    const { application, interview } = data;
    const currentStageIndex = stages.findIndex(s => s.id === application.stage);
    const isRejected = application.stage === 'REJECTED';

    return (
        <div className="max-w-5xl mx-auto space-y-8 animate-fadeIn pb-20">
            {/* Top Navigation */}
            <div className="flex items-center justify-between">
                <button
                    onClick={() => router.back()}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-500/5 hover:bg-slate-500/10 transition-all font-bold text-xs uppercase tracking-widest border border-slate-500/10"
                >
                    <ChevronLeft className="w-4 h-4" />
                    Back to Applications
                </button>
                <div className="flex items-center gap-2 opacity-40 font-black text-[9px] uppercase tracking-widest">
                    <span>Application ID:</span>
                    <span className="bg-slate-500/10 px-2 py-1 rounded">{application._id}</span>
                </div>
            </div>

            {/* Header Card */}
            <div className="relative overflow-hidden group">
                {/* Background Decoration */}
                <div className="absolute top-0 right-0 w-1/3 h-full bg-gradient-to-l from-blue-600/5 to-transparent pointer-events-none"></div>

                <div className="card p-10 relative z-10 bg-slate-500/[0.02] border-none shadow-2xl overflow-hidden">
                    <div className="flex flex-col md:flex-row gap-8 items-start">
                        <div className="w-24 h-24 rounded-3xl bg-blue-600/10 flex items-center justify-center text-blue-600 shrink-0 shadow-inner">
                            {application.company?.logo ? (
                                <img src={application.company.logo} alt={application.company.name} className="w-16 h-16 object-contain" />
                            ) : (
                                <Building2 className="w-12 h-12" />
                            )}
                        </div>

                        <div className="flex-1 space-y-4">
                            <div>
                                <div className="flex items-center gap-3 mb-2">
                                    <span className="px-3 py-1 bg-blue-600/10 text-blue-600 rounded-full text-[10px] font-black uppercase tracking-widest">
                                        {application.job?.seniority || 'Full Time'}
                                    </span>
                                    <span className="flex items-center gap-1.5 opacity-40 text-[10px] font-bold uppercase tracking-wider">
                                        <Clock className="w-3.5 h-3.5" />
                                        Applied {new Date(application.createdAt).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
                                    </span>
                                </div>
                                <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tighter" style={{ color: 'var(--text)' }}>
                                    {application.job?.title}
                                </h1>
                                <p className="text-xl opacity-60 font-medium">{application.company?.name}</p>
                            </div>

                            <div className="flex flex-wrap gap-6 pt-4 border-t border-slate-500/10">
                                <div className="flex items-center gap-2 opacity-50">
                                    <MapPin className="w-4 h-4 text-blue-600" />
                                    <span className="text-xs font-bold uppercase tracking-widest">{application.job?.location || 'Remote'}</span>
                                </div>
                                <div className="flex items-center gap-2 opacity-50">
                                    <Globe className="w-4 h-4 text-purple-600" />
                                    <span className="text-xs font-bold uppercase tracking-widest">{application.job?.industry || 'Technology'}</span>
                                </div>
                                {application.job?.salaryRange && (
                                    <div className="flex items-center gap-2 opacity-50">
                                        <Briefcase className="w-4 h-4 text-green-600" />
                                        <span className="text-xs font-bold uppercase tracking-widest">{application.job.salaryRange}</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Status Badge Large */}
                        <div className="shrink-0 flex flex-col items-center gap-3 p-6 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-sm self-center md:self-start">
                            <p className="text-[9px] font-black uppercase tracking-[0.2em] opacity-40">Current Status</p>
                            <span className={`px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest ${isRejected ? 'bg-red-600 text-white shadow-lg shadow-red-600/20' : 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                                }`}>
                                {isRejected ? 'Application Rejected' : application.stage.replace('_', ' ')}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column - Progress & Details */}
                <div className="lg:col-span-2 space-y-8">
                    {/* Application Timeline */}
                    <div className="card p-10 bg-slate-500/[0.02] border-none">
                        <h2 className="text-xs font-black uppercase tracking-widest opacity-40 mb-10 flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-blue-600"></div>
                            Application Progress
                        </h2>

                        <div className="relative">
                            {/* Vertical Line */}
                            <div className="absolute left-[23px] top-2 bottom-2 w-0.5 bg-slate-500/10"></div>

                            <div className="space-y-12">
                                {stages.map((stage, index) => {
                                    const isActive = index < currentStageIndex;
                                    const isCurrent = index === currentStageIndex;
                                    const StageIcon = stage.icon;

                                    return (
                                        <div key={stage.id} className="flex gap-6 relative group">
                                            <div className={`relative z-10 w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-500 ${isCurrent
                                                ? 'bg-blue-600 text-white scale-110 shadow-2xl shadow-blue-600/40 ring-4 ring-blue-600/10'
                                                : isActive
                                                    ? 'bg-green-600/10 text-green-600'
                                                    : 'bg-slate-500/10 text-slate-400 opacity-40'
                                                }`}>
                                                {isActive ? <CheckCircle className="w-6 h-6" /> : <StageIcon className="w-6 h-6" />}

                                                {isCurrent && (
                                                    <div className="absolute -right-1 -bottom-1 w-4 h-4 bg-white dark:bg-slate-900 rounded-full flex items-center justify-center">
                                                        <div className="w-2 h-2 bg-blue-600 rounded-full animate-ping"></div>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="pt-1.5 scroll-mt-20">
                                                <h3 className={`text-sm font-black uppercase tracking-widest ${isCurrent ? 'text-blue-600' : isActive ? 'text-green-600 opacity-60' : 'opacity-30'
                                                    }`}>
                                                    {stage.label}
                                                </h3>
                                                <p className={`mt-1 text-xs font-medium ${isCurrent ? 'opacity-70' : 'opacity-30'}`}>
                                                    {isCurrent
                                                        ? 'Your application is currently at this stage. Keep an eye on your dashboard.'
                                                        : isActive
                                                            ? 'Successfully completed this stage.'
                                                            : 'Awaiting completion of previous stages.'}
                                                </p>

                                                {isCurrent && stage.id === 'AI_INTERVIEW' && (
                                                    <Link
                                                        href="/portal/interviews"
                                                        className="mt-4 btn btn-primary px-6 py-3 text-[10px] inline-flex items-center gap-2 group-hover:translate-x-2 transition-transform"
                                                    >
                                                        Take Assessment <ArrowRight className="w-3 h-3" />
                                                    </Link>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}

                                {isRejected && (
                                    <div className="flex gap-6 relative group">
                                        <div className="relative z-10 w-12 h-12 rounded-2xl bg-red-600 text-white flex items-center justify-center shadow-2xl shadow-red-600/40">
                                            <XCircle className="w-6 h-6" />
                                        </div>
                                        <div className="pt-1.5">
                                            <h3 className="text-sm font-black uppercase tracking-widest text-red-600">Application Rejected</h3>
                                            <p className="mt-1 text-xs font-medium opacity-70">
                                                Thank you for your interest. Unfortunately, the company has decided to move forward with other candidates at this time.
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Job Description Card */}
                    <div className="card p-10 bg-slate-500/[0.02] border-none">
                        <h2 className="text-xs font-black uppercase tracking-widest opacity-40 mb-6 flex items-center gap-2">
                            <Briefcase className="w-4 h-4 text-blue-600" />
                            Job Overview
                        </h2>

                        <div className="prose prose-sm dark:prose-invert max-w-none text-slate-400 leading-relaxed font-medium">
                            <p className="whitespace-pre-line">
                                {application.job?.description || 'No description available for this position.'}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Right Column - Application Info & Actions */}
                <div className="space-y-8">
                    {/* Your Submission Card */}
                    <div className="card p-8 bg-slate-500/[0.02] border-none overflow-hidden relative group">
                        <div className="absolute top-0 right-0 p-8 opacity-[0.03] group-hover:scale-125 transition-transform duration-700">
                            <User className="w-32 h-32" />
                        </div>

                        <h2 className="text-xs font-black uppercase tracking-widest opacity-40 mb-6">Your Submission</h2>

                        <div className="space-y-6 relative z-10">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-600 shrink-0">
                                    <User className="w-5 h-5" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[10px] font-black uppercase tracking-widest opacity-30">Full Name</p>
                                    <p className="text-sm font-bold truncate">{application.name}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-purple-600/10 flex items-center justify-center text-purple-600 shrink-0">
                                    <Mail className="w-5 h-5" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[10px] font-black uppercase tracking-widest opacity-30">Email Address</p>
                                    <p className="text-sm font-bold truncate">{application.email || 'Not provided'}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-indigo-600/10 flex items-center justify-center text-indigo-600 shrink-0">
                                    <FileText className="w-5 h-5" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="text-[10px] font-black uppercase tracking-widest opacity-30">Submitted CV</p>
                                    <a
                                        href={application.cvUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1 mt-0.5"
                                    >
                                        View Resume <ArrowRight className="w-3 h-3" />
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Interview Info (If Scheduled) */}
                    {interview && (
                        <div className="card p-8 bg-gradient-to-br from-indigo-600/10 via-purple-600/5 to-transparent border-indigo-600/20">
                            <h2 className="text-xs font-black uppercase tracking-widest opacity-40 mb-6 flex items-center gap-2">
                                <Video className="w-4 h-4 text-indigo-600" />
                                Interview Scheduled
                            </h2>

                            <div className="space-y-4">
                                <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                                    <div className="flex items-center gap-3 mb-3">
                                        <Calendar className="w-4 h-4 text-indigo-600" />
                                        <p className="text-xs font-bold uppercase tracking-widest">
                                            {new Date(interview.scheduledAt).toLocaleString(undefined, {
                                                month: 'short',
                                                day: 'numeric',
                                                hour: '2-digit',
                                                minute: '2-digit'
                                            })}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="px-3 py-1 bg-indigo-600/20 text-indigo-600 rounded-lg text-[9px] font-black uppercase tracking-widest">
                                            {interview.type.replace('_', ' ')}
                                        </div>
                                    </div>
                                </div>

                                {interview.meetingLink && (
                                    <a
                                        href={interview.meetingLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="btn btn-primary w-full py-4 text-[10px] font-black uppercase tracking-widest bg-indigo-600 hover:bg-indigo-700 shadow-xl shadow-indigo-600/20"
                                    >
                                        Join Meeting
                                    </a>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Quick Tips */}
                    <div className="card p-8 bg-slate-500/[0.02] border-none border-l-4 border-l-blue-600">
                        <h2 className="text-xs font-black uppercase tracking-widest opacity-40 mb-4 flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-yellow-500" />
                            Next Steps
                        </h2>
                        <ul className="space-y-4">
                            <li className="flex gap-3">
                                <span className="w-5 h-5 rounded-full bg-blue-600/10 flex items-center justify-center text-[10px] font-black shrink-0">1</span>
                                <p className="text-[11px] font-medium opacity-60">Complete any pending assessments in the 'My Interviews' tab.</p>
                            </li>
                            <li className="flex gap-3">
                                <span className="w-5 h-5 rounded-full bg-blue-600/10 flex items-center justify-center text-[10px] font-black shrink-0">2</span>
                                <p className="text-[11px] font-medium opacity-60">Make sure your profile is fully up to date with your latest experience.</p>
                            </li>
                            <li className="flex gap-3">
                                <span className="w-5 h-5 rounded-full bg-blue-600/10 flex items-center justify-center text-[10px] font-black shrink-0">3</span>
                                <p className="text-[11px] font-medium opacity-60">Prepare for the common AI interview questions if your stage is 'AI Assessment'.</p>
                            </li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
}

function XCircle(props: any) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <circle cx="12" cy="12" r="10" />
            <path d="m15 9-6 6" />
            <path d="m9 9 6 6" />
        </svg>
    );
}
