'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { jobsApi, candidatesApi } from '@/lib/api';
import { Job, Candidate } from '@/types';
import { Download, Share2, Linkedin, Mail, Link as LinkIcon, Check } from 'lucide-react';
import ShareModal from '@/components/ShareModal';
import CandidateEvaluation from '@/components/CandidateEvaluation';

const stageColors: Record<string, string> = {
    SOURCING: 'bg-slate-500',
    SCREENING: 'bg-blue-500',
    AI_INTERVIEW: 'bg-purple-500',
    MANUAL_INTERVIEW: 'bg-yellow-500',
    SELECTED: 'bg-green-500',
    REJECTED: 'bg-red-500',
};

export default function JobDetailPage() {
    const params = useParams();
    const router = useRouter();
    const [job, setJob] = useState<Job | null>(null);
    const [candidates, setCandidates] = useState<Candidate[]>([]);
    const [loading, setLoading] = useState(true);
    const [downloading, setDownloading] = useState(false);
    const [showShareMenu, setShowShareMenu] = useState(false);
    const [showEmailModal, setShowEmailModal] = useState(false);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [jobRes, candidatesRes] = await Promise.all([
                    jobsApi.get(params.id as string),
                    candidatesApi.list({ jobId: params.id as string }),
                ]);
                setJob(jobRes.data.job);
                setCandidates(candidatesRes.data.candidates);
            } catch (error) {
                console.error('Failed to fetch job:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [params.id]);

    const handleStatusChange = async (status: string) => {
        try {
            await jobsApi.update(params.id as string, { status });
            setJob((prev) => prev ? { ...prev, status: status as any } : null);
        } catch (error) {
            console.error('Failed to update status:', error);
        }
    };

    const handleDownload = async () => {
        setDownloading(true);
        try {
            const response = await jobsApi.download(params.id as string);
            const blob = new Blob([response.data], {
                type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
            });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${job?.title?.replace(/[^a-zA-Z0-9]/g, '_')}_JD.docx`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        } catch (error) {
            console.error('Failed to download:', error);
        } finally {
            setDownloading(false);
        }
    };

    const getPublicUrl = () => {
        const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
        return `${baseUrl}/jobs/view/${params.id}`;
    };

    const handleShareLinkedIn = () => {
        const url = getPublicUrl();
        const text = encodeURIComponent(`Check out this job opportunity: ${job?.title}`);
        window.open(
            `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
            '_blank',
            'width=600,height=600'
        );
        setShowShareMenu(false);
    };

    const handleCopyLink = async () => {
        const url = getPublicUrl();
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        setShowShareMenu(false);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
        );
    }

    if (!job) {
        return <div className="text-center text-slate-400">Job not found</div>;
    }

    return (
        <div className="animate-fadeIn max-w-6xl mx-auto pb-20">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-8 mb-12">
                <div className="flex-1">
                    <div className="flex items-center gap-3 mb-4">
                        <button onClick={() => router.back()} className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40 hover:opacity-100 transition-opacity flex items-center gap-2">
                            <span className="text-sm">←</span> Return to roles
                        </button>
                    </div>
                    <h1 className="text-5xl font-black uppercase tracking-tight leading-tight" style={{ color: 'var(--text)' }}>{job.title}</h1>
                    <div className="flex gap-3 mt-6">
                        <span className="text-[9px] font-black px-3 py-1.5 rounded-lg bg-blue-600/5 text-blue-600 uppercase tracking-widest shadow-sm">{job.industry}</span>
                        <span className="text-[9px] font-black px-3 py-1.5 rounded-lg bg-indigo-600/5 text-indigo-600 uppercase tracking-widest shadow-sm">{job.seniority}</span>
                        {job.location && (
                            <span className="text-[9px] font-black px-3 py-1.5 rounded-lg bg-slate-500/10 opacity-60 uppercase tracking-widest shadow-sm">{job.location}</span>
                        )}
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                    {/* Share Button */}
                    <div className="relative">
                        <button
                            onClick={() => setShowShareMenu(!showShareMenu)}
                            className="p-3.5 px-6 rounded-2xl bg-slate-500/5 hover:bg-slate-500/10 border border-slate-500/10 transition-all flex items-center gap-3 text-[10px] font-black uppercase tracking-widest"
                        >
                            <Share2 className="w-4 h-4 text-blue-600" />
                            Coordinate Share
                        </button>

                        {showShareMenu && (
                            <div className="absolute right-0 top-full mt-4 w-64 p-3 rounded-2xl shadow-2xl z-20 overflow-hidden"
                                style={{ background: 'var(--surface)', border: '1px solid var(--surface-border)' }}>
                                <div className="text-[8px] font-black opacity-20 uppercase tracking-[0.2em] mb-3 px-3">External Channels</div>
                                <button
                                    onClick={handleShareLinkedIn}
                                    className="w-full flex items-center gap-4 px-4 py-4 hover:bg-blue-600/5 text-left rounded-xl transition-all font-black text-[10px] uppercase tracking-widest"
                                >
                                    <div className="w-10 h-10 rounded-xl bg-blue-600/10 flex items-center justify-center">
                                        <Linkedin className="w-5 h-5 text-blue-600" />
                                    </div>
                                    Sync to LinkedIn
                                </button>
                                <button
                                    onClick={() => { setShowEmailModal(true); setShowShareMenu(false); }}
                                    className="w-full flex items-center gap-4 px-4 py-4 hover:bg-green-600/5 text-left rounded-xl transition-all font-black text-[10px] uppercase tracking-widest"
                                >
                                    <div className="w-10 h-10 rounded-xl bg-green-600/10 flex items-center justify-center">
                                        <Mail className="w-5 h-5 text-green-600" />
                                    </div>
                                    Direct Invitation
                                </button>
                                <div className="h-px bg-slate-500/5 my-2"></div>
                                <button
                                    onClick={handleCopyLink}
                                    className="w-full flex items-center gap-4 px-4 py-4 hover:bg-purple-600/5 text-left rounded-xl transition-all font-black text-[10px] uppercase tracking-widest"
                                >
                                    <div className="w-10 h-10 rounded-xl bg-purple-600/10 flex items-center justify-center">
                                        {copied ? <Check className="w-5 h-5 text-green-600" /> : <LinkIcon className="w-5 h-5 text-purple-600" />}
                                    </div>
                                    {copied ? 'Link Cached!' : 'Copy Posting URL'}
                                </button>
                            </div>
                        )}
                    </div>

                    <button
                        onClick={handleDownload}
                        disabled={downloading}
                        className="p-3.5 px-6 rounded-2xl bg-slate-500/5 hover:bg-slate-500/10 border border-slate-500/10 transition-all flex items-center gap-3 text-[10px] font-black uppercase tracking-widest"
                    >
                        <Download className="w-4 h-4 text-indigo-600" />
                        {downloading ? 'Syncing...' : 'Export JD.docx'}
                    </button>

                    <div className="h-10 w-px bg-slate-500/10 mx-2 hidden sm:block"></div>

                    <select
                        value={job.status}
                        onChange={(e) => handleStatusChange(e.target.value)}
                        className="input py-3.5 px-6 font-black text-[10px] uppercase tracking-[0.2em] bg-blue-600 border-none text-white shadow-2xl shadow-blue-600/30 cursor-pointer hover:scale-105 transition-transform appearance-none min-w-[140px] text-center"
                    >
                        <option value="ACTIVE">● ACTIVE</option>
                        <option value="PAUSED">○ PAUSED</option>
                        <option value="CLOSED">⨯ CLOSED</option>
                        <option value="DRAFT">▭ DRAFT</option>
                    </select>
                </div>
            </div>

            {/* Email Share Modal */}
            <ShareModal
                isOpen={showEmailModal}
                onClose={() => setShowEmailModal(false)}
                jobId={job._id}
                jobTitle={job.title}
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Left Column: Job Description */}
                <div className="space-y-6">
                    <div className="card shadow-2xl overflow-hidden border-none p-0 bg-slate-500/[0.02] relative">
                        <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-600/20"></div>

                        {/* Cover Image */}
                        {job.coverImage && (
                            <div className="w-full h-40 relative overflow-hidden">
                                <img
                                    src={job.coverImage}
                                    alt={job.title}
                                    className="w-full h-full object-cover"
                                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
                            </div>
                        )}

                        <div className="p-8">
                            {/* Notification Email Badge */}
                            {job.notificationEmail && (
                                <div className="mb-4 flex items-center gap-2 text-[9px] font-black uppercase tracking-widest opacity-40">
                                    <Mail className="w-3 h-3" />
                                    Notifications: {job.notificationEmail}
                                </div>
                            )}

                            <h2 className="text-[10px] font-black uppercase mb-6 tracking-[0.3em] opacity-30 flex items-center gap-4">
                                <div className="w-1 h-4 bg-blue-600 rounded-full"></div>
                                Operational Description
                                <div className="h-px flex-1 bg-slate-500/5"></div>
                            </h2>
                            <div className="prose prose-blue max-w-none">
                                <pre className="whitespace-pre-wrap text-sm font-medium leading-relaxed font-sans italic opacity-80 max-h-[500px] overflow-y-auto" style={{ color: 'var(--text)' }}>
                                    {job.description}
                                </pre>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column: Candidate Evaluation */}
                <div className="space-y-6">
                    <div className="card shadow-2xl p-8 border-none bg-slate-500/[0.02]">
                        <h2 className="text-lg font-black uppercase tracking-tight mb-8 flex items-center gap-3">
                            <div className="w-1.5 h-6 bg-indigo-600 rounded-full"></div>
                            Candidate Evaluation
                        </h2>

                        <CandidateEvaluation
                            job={job}
                            initialCandidates={candidates}
                            jobDescription={job.description}
                            jobTitle={job.title}
                        />
                    </div>
                </div>
            </div>

        </div>
    );
}
