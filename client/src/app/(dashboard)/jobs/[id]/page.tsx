'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { jobsApi, candidatesApi } from '@/lib/api';
import { Job, Candidate } from '@/types';
import { Download, Share2, Linkedin, Mail, Link as LinkIcon, Check } from 'lucide-react';
import ShareModal from '@/components/ShareModal';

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

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                {/* Job Description */}
                <div className="lg:col-span-2 card shadow-2xl overflow-hidden border-none p-0 bg-slate-500/[0.02] relative">
                    <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-600/20"></div>

                    {/* Cover Image */}
                    {job.coverImage && (
                        <div className="w-full h-48 relative overflow-hidden">
                            <img
                                src={job.coverImage}
                                alt={job.title}
                                className="w-full h-full object-cover"
                                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
                        </div>
                    )}

                    <div className="p-10">
                        {/* Notification Email Badge */}
                        {job.notificationEmail && (
                            <div className="mb-6 flex items-center gap-2 text-[9px] font-black uppercase tracking-widest opacity-40">
                                <Mail className="w-3 h-3" />
                                Notifications: {job.notificationEmail}
                            </div>
                        )}

                        <h2 className="text-[10px] font-black uppercase mb-10 tracking-[0.3em] opacity-30 flex items-center gap-4">
                            Operational Description
                            <div className="h-px flex-1 bg-slate-500/5"></div>
                        </h2>
                        <div className="prose prose-blue max-w-none">
                            <pre className="whitespace-pre-wrap text-base font-medium leading-relaxed font-sans italic opacity-80" style={{ color: 'var(--text)' }}>
                                {job.description}
                            </pre>
                        </div>
                    </div>
                </div>

                {/* Candidates Section */}
                <div className="card shadow-2xl overflow-hidden border-none p-0 bg-slate-500/[0.02]">
                    <div className="p-8 pb-4">
                        <div className="flex items-center justify-between mb-8">
                            <h2 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-30">Talent Pool</h2>
                            <span className="p-1 px-3 bg-blue-600/10 text-blue-600 rounded-lg text-[10px] font-black shadow-sm">{candidates.length}</span>
                        </div>

                        {candidates.length === 0 ? (
                            <div className="text-center py-16 border-2 border-dashed border-slate-500/10 rounded-3xl">
                                <p className="opacity-30 mb-8 font-black text-[10px] uppercase tracking-widest italic">Inventory currently depleted</p>
                                <Link href={`/candidates?jobId=${job._id}`} className="p-3 px-6 rounded-xl bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest shadow-xl shadow-blue-600/20 inline-block">
                                    + Manual Ingest
                                </Link>
                            </div>
                        ) : (
                            <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 no-scrollbar">
                                {candidates.map((candidate) => (
                                    <Link
                                        key={candidate._id}
                                        href={`/candidates/${candidate._id}`}
                                        className="block p-6 rounded-2xl bg-slate-500/[0.03] hover:bg-blue-600/[0.05] border border-transparent hover:border-blue-600/10 transition-all group relative overflow-hidden"
                                    >
                                        <div className="absolute top-0 right-0 w-1 h-full bg-blue-600 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                                        <div className="flex items-center justify-between mb-4">
                                            <p className="font-bold group-hover:text-blue-600 transition-colors uppercase text-sm tracking-tight" style={{ color: 'var(--text)' }}>{candidate.name}</p>
                                            {candidate.compatibilityScore !== undefined && (
                                                <span
                                                    className={`text-sm font-black ${candidate.compatibilityScore >= 70 ? 'text-green-500' : 'text-yellow-500'}`}
                                                >
                                                    {candidate.compatibilityScore}%
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <div className={`w-1.5 h-1.5 rounded-full ${stageColors[candidate.stage]}`} />
                                            <span className="text-[9px] font-black uppercase opacity-30 tracking-[0.1em]">{candidate.stage.replace('_', ' ')}</span>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
