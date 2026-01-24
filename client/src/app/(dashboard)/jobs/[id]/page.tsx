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
        <div className="animate-fadeIn">
            {/* Header */}
            <div className="flex items-start justify-between mb-8">
                <div>
                    <div className="flex items-center gap-3 mb-2">
                        <button onClick={() => router.back()} className="text-slate-400 hover:text-white">
                            ← Back
                        </button>
                    </div>
                    <h1 className="text-3xl font-bold text-white">{job.title}</h1>
                    <div className="flex gap-2 mt-2">
                        <span className="text-sm bg-slate-700 px-3 py-1 rounded">{job.industry}</span>
                        <span className="text-sm bg-slate-700 px-3 py-1 rounded">{job.seniority}</span>
                        {job.location && (
                            <span className="text-sm bg-slate-700 px-3 py-1 rounded">{job.location}</span>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    {/* Share Button */}
                    <div className="relative">
                        <button
                            onClick={() => setShowShareMenu(!showShareMenu)}
                            className="btn btn-ghost flex items-center gap-2"
                        >
                            <Share2 className="w-4 h-4" />
                            Share
                        </button>

                        {showShareMenu && (
                            <div className="absolute right-0 top-full mt-2 w-48 bg-slate-800 border border-slate-700 rounded-lg shadow-xl z-10">
                                <button
                                    onClick={handleShareLinkedIn}
                                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-700 text-left rounded-t-lg"
                                >
                                    <Linkedin className="w-4 h-4 text-blue-400" />
                                    Share on LinkedIn
                                </button>
                                <button
                                    onClick={() => { setShowEmailModal(true); setShowShareMenu(false); }}
                                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-700 text-left"
                                >
                                    <Mail className="w-4 h-4 text-green-400" />
                                    Send via Email
                                </button>
                                <button
                                    onClick={handleCopyLink}
                                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-700 text-left rounded-b-lg"
                                >
                                    {copied ? (
                                        <>
                                            <Check className="w-4 h-4 text-green-400" />
                                            Link Copied!
                                        </>
                                    ) : (
                                        <>
                                            <LinkIcon className="w-4 h-4 text-purple-400" />
                                            Copy Link
                                        </>
                                    )}
                                </button>
                            </div>
                        )}
                    </div>

                    <button
                        onClick={handleDownload}
                        disabled={downloading}
                        className="btn btn-ghost flex items-center gap-2"
                        title="Download as Word Document"
                    >
                        <Download className="w-4 h-4" />
                        {downloading ? 'Downloading...' : 'Download JD'}
                    </button>
                    <select
                        value={job.status}
                        onChange={(e) => handleStatusChange(e.target.value)}
                        className="input py-2"
                    >
                        <option value="ACTIVE">Active</option>
                        <option value="PAUSED">Paused</option>
                        <option value="CLOSED">Closed</option>
                        <option value="DRAFT">Draft</option>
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

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Job Description */}
                <div className="lg:col-span-2 card">
                    <h2 className="text-xl font-semibold mb-4">Job Description</h2>
                    <pre className="whitespace-pre-wrap text-slate-300 text-sm font-sans leading-relaxed">
                        {job.description}
                    </pre>
                </div>

                {/* Candidates Section */}
                <div className="card">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-semibold">Candidates</h2>
                        <span className="text-slate-400">{candidates.length}</span>
                    </div>

                    {candidates.length === 0 ? (
                        <div className="text-center py-8">
                            <p className="text-slate-400 mb-4">No candidates yet</p>
                            <Link href={`/candidates?jobId=${job._id}`} className="btn btn-primary">
                                + Add Candidates
                            </Link>
                        </div>
                    ) : (
                        <div className="space-y-3 max-h-96 overflow-y-auto">
                            {candidates.map((candidate) => (
                                <Link
                                    key={candidate._id}
                                    href={`/candidates/${candidate._id}`}
                                    className="block p-3 bg-slate-700/30 rounded-lg hover:bg-slate-700/50 transition-all"
                                >
                                    <div className="flex items-center justify-between">
                                        <p className="font-medium text-white">{candidate.name}</p>
                                        {candidate.compatibilityScore !== undefined && (
                                            <span
                                                className={`text-sm font-bold ${candidate.compatibilityScore >= 80
                                                    ? 'text-green-400'
                                                    : candidate.compatibilityScore >= 60
                                                        ? 'text-yellow-400'
                                                        : 'text-red-400'
                                                    }`}
                                            >
                                                {candidate.compatibilityScore}%
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2 mt-2">
                                        <span
                                            className={`w-2 h-2 rounded-full ${stageColors[candidate.stage]}`}
                                        />
                                        <span className="text-xs text-slate-400">{candidate.stage.replace('_', ' ')}</span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
