'use client';

import { useEffect, useState, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { candidatesApi, jobsApi } from '@/lib/api';
import { Candidate, Job } from '@/types';

const stageColors: Record<string, string> = {
    SOURCING: 'badge-info',
    SCREENING: 'badge-info',
    AI_INTERVIEW: 'badge-warning',
    MANUAL_INTERVIEW: 'badge-warning',
    SELECTED: 'badge-success',
    REJECTED: 'badge-danger',
};

function CandidatesContent() {
    // const searchParams = useSearchParams();
    const jobIdParam = ''; // searchParams.get('jobId');

    const [candidates, setCandidates] = useState<Candidate[]>([]);
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedJob, setSelectedJob] = useState(jobIdParam || '');
    const [stageFilter, setStageFilter] = useState('');

    // Upload modal state
    const [showUpload, setShowUpload] = useState(false);
    const [uploadData, setUploadData] = useState({ name: '', email: '', phone: '' });
    const [uploadFile, setUploadFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);

    const fetchCandidates = useCallback(async () => {
        try {
            const params: any = {};
            if (selectedJob) params.jobId = selectedJob;
            if (stageFilter) params.stage = stageFilter;
            const res = await candidatesApi.list(params);
            setCandidates(res.data.candidates);
        } catch (error) {
            console.error('Failed to fetch candidates:', error);
        }
    }, [selectedJob, stageFilter]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [_, jobsRes] = await Promise.all([
                    fetchCandidates(),
                    jobsApi.list(),
                ]);
                setJobs(jobsRes.data.jobs);
            } catch (error) {
                console.error('Failed to fetch data:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [fetchCandidates]);

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!uploadFile || !selectedJob) return;

        setUploading(true);
        try {
            const formData = new FormData();
            formData.append('cv', uploadFile);
            formData.append('jobId', selectedJob);
            formData.append('name', uploadData.name);
            formData.append('email', uploadData.email);
            if (uploadData.phone) formData.append('phone', uploadData.phone);

            await candidatesApi.upload(formData);
            setShowUpload(false);
            setUploadData({ name: '', email: '', phone: '' });
            setUploadFile(null);
            fetchCandidates();
        } catch (error) {
            console.error('Upload failed:', error);
        } finally {
            setUploading(false);
        }
    };

    const handleAnalyze = async (candidateId: string) => {
        try {
            await candidatesApi.analyze(candidateId);
            fetchCandidates();
        } catch (error) {
            console.error('Analysis failed:', error);
        }
    };

    const stages = ['', 'SOURCING', 'SCREENING', 'AI_INTERVIEW', 'MANUAL_INTERVIEW', 'SELECTED', 'REJECTED'];

    return (
        <div className="animate-fadeIn">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-6 mb-10">
                <div>
                    <h1 className="text-4xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>Talent Pipeline</h1>
                    <p className="opacity-60 mt-1 font-medium italic">Monitor and curate your prospective candidates</p>
                </div>
                <button onClick={() => setShowUpload(true)} className="p-3 px-6 rounded-xl bg-blue-600 text-white shadow-xl shadow-blue-600/20 flex items-center gap-2 font-black uppercase text-[10px] tracking-widest hover:scale-[1.02] transition-transform">
                    + Ingest Candidate CV
                </button>
            </div>

            {/* Filters */}
            <div className="flex gap-4 mb-8 flex-wrap p-2 rounded-2xl bg-slate-500/5 w-fit">
                <select
                    value={selectedJob}
                    onChange={(e) => setSelectedJob(e.target.value)}
                    className="input py-2 pl-4 pr-10 font-black text-[10px] uppercase tracking-widest border-none bg-transparent hover:bg-slate-500/5 transition-all cursor-pointer appearance-none min-w-[200px]"
                >
                    <option value="">All Strategic Roles</option>
                    {jobs.map((job) => (
                        <option key={job._id} value={job._id}>
                            {job.title}
                        </option>
                    ))}
                </select>

                <div className="w-px h-6 bg-slate-500/10 my-auto hidden sm:block"></div>

                <select
                    value={stageFilter}
                    onChange={(e) => setStageFilter(e.target.value)}
                    className="input py-2 pl-4 pr-10 font-black text-[10px] uppercase tracking-widest border-none bg-transparent hover:bg-slate-500/5 transition-all cursor-pointer appearance-none min-w-[150px]"
                >
                    <option value="">All Workflow Stages</option>
                    {stages.filter(s => s).map((stage) => (
                        <option key={stage} value={stage}>
                            {stage.replace('_', ' ')}
                        </option>
                    ))}
                </select>
            </div>

            {/* Candidates Table */}
            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
                </div>
            ) : candidates.length === 0 ? (
                <div className="card text-center py-24 border-2 border-dashed border-slate-500/10">
                    <span className="text-6xl mb-6 block grayscale opacity-30">👥</span>
                    <h3 className="text-xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>Zero Candidates Found</h3>
                    <p className="opacity-40 text-sm font-bold mt-2 uppercase tracking-widest max-w-sm mx-auto p-4 italic">Expand your talent pool by manually ingesting CVs or deploying role postings.</p>
                </div>
            ) : (
                <div className="card shadow-2xl overflow-hidden border-none p-0 bg-slate-500/[0.02]">
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse">
                            <thead>
                                <tr className="bg-slate-500/5">
                                    <th className="text-left p-6 text-[10px] font-black uppercase tracking-widest opacity-60">Candidate Identity</th>
                                    <th className="text-left p-6 text-[10px] font-black uppercase tracking-widest opacity-60">AI Compatibility</th>
                                    <th className="text-left p-6 text-[10px] font-black uppercase tracking-widest opacity-60">Vetting Score</th>
                                    <th className="text-left p-6 text-[10px] font-black uppercase tracking-widest opacity-60">Current Phase</th>
                                    <th className="text-left p-6 text-[10px] font-black uppercase tracking-widest opacity-60">Medium</th>
                                    <th className="text-right p-6 text-[10px] font-black uppercase tracking-widest opacity-60">Operations</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-500/5">
                                {candidates.map((candidate) => (
                                    <tr key={candidate._id} className="hover:bg-blue-600/[0.02] transition-colors group">
                                        <td className="p-6">
                                            <Link href={`/candidates/${candidate._id}`} className="block">
                                                <p className="font-bold group-hover:text-blue-600 transition-colors uppercase text-sm tracking-tight" style={{ color: 'var(--text)' }}>{candidate.name}</p>
                                                <p className="text-[10px] font-black opacity-30 uppercase tracking-tighter mt-1">{candidate.email}</p>
                                            </Link>
                                        </td>
                                        <td className="p-6">
                                            {candidate.compatibilityScore !== undefined ? (
                                                <div className="flex items-center gap-3">
                                                    <span className={`text-xl font-black ${candidate.compatibilityScore >= 70 ? 'text-green-500' : 'text-yellow-500'}`}>
                                                        {candidate.compatibilityScore}%
                                                    </span>
                                                    <div className="w-16 h-1.5 bg-slate-500/10 rounded-full hidden lg:block overflow-hidden">
                                                        <div className={`h-full rounded-full transition-all duration-1000 ${candidate.compatibilityScore >= 70 ? 'bg-green-500' : 'bg-yellow-500'}`} style={{ width: `${candidate.compatibilityScore}%` }} />
                                                    </div>
                                                </div>
                                            ) : (
                                                <span className="text-[10px] font-black opacity-30 uppercase italic animate-pulse">Processing...</span>
                                            )}
                                        </td>
                                        <td className="p-6">
                                            {(candidate as any).assessmentScore !== undefined ? (
                                                <div className="flex flex-col">
                                                    <span className={`text-xl font-black ${(candidate as any).assessmentScore >= 70 ? 'text-blue-600' : 'opacity-40'}`}>
                                                        {(candidate as any).assessmentScore}%
                                                    </span>
                                                    {(candidate as any).assessmentResults?.tabSwitches > 0 && (
                                                        <span className="text-[8px] text-red-500 font-bold tracking-widest bg-red-500/10 px-2 py-0.5 rounded-sm w-fit mt-2 uppercase shadow-sm">Integrity Alert</span>
                                                    )}
                                                </div>
                                            ) : (
                                                <span className="text-[10px] font-black opacity-20 uppercase tracking-widest">Awaiting Vetting</span>
                                            )}
                                        </td>
                                        <td className="p-6">
                                            <span className={`text-[9px] font-black px-3 py-1.5 rounded uppercase tracking-tighter ${stageColors[candidate.stage]}`}>
                                                {candidate.stage.replace('_', ' ')}
                                            </span>
                                        </td>
                                        <td className="p-6">
                                            <span className="text-[9px] font-black py-1 px-2 rounded bg-slate-500/5 opacity-40 uppercase tracking-widest">{candidate.source}</span>
                                        </td>
                                        <td className="p-6 text-right">
                                            {!candidate.compatibilityScore ? (
                                                <button
                                                    onClick={() => handleAnalyze(candidate._id)}
                                                    className="p-2.5 px-4 rounded-xl bg-blue-600/5 text-blue-600 text-[10px] font-black uppercase tracking-widest hover:bg-blue-600 hover:text-white transition-all shadow-lg hover:shadow-blue-600/20"
                                                >
                                                    🔍 Trigger AI analysis
                                                </button>
                                            ) : (
                                                <Link href={`/candidates/${candidate._id}`} className="p-2.5 px-4 rounded-xl border border-slate-500/10 text-[10px] font-black uppercase tracking-widest hover:bg-slate-500/5 transition-all">
                                                    View Dossier
                                                </Link>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Upload Modal */}
            {showUpload && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
                    <div className="bg-slate-800 border-none rounded-3xl p-10 w-full max-w-md shadow-2xl relative overflow-hidden"
                        style={{ background: 'var(--surface)', border: '1px solid var(--surface-border)' }}>
                        <div className="absolute top-0 left-0 w-full h-1.5 bg-blue-600 drop-shadow-[0_0_10px_rgba(59,130,246,0.5)]"></div>

                        <h2 className="text-3xl font-black mb-2 uppercase tracking-tight" style={{ color: 'var(--text)' }}>Ingest Document</h2>
                        <p className="opacity-40 text-[10px] font-black uppercase tracking-widest mb-10 italic">Securely upload candidate CV for AI processing</p>

                        <form onSubmit={handleUpload} className="space-y-6">
                            <div className="space-y-2">
                                <label className="input-label ml-1">Strategic Role Alignment *</label>
                                <select
                                    value={selectedJob}
                                    onChange={(e) => setSelectedJob(e.target.value)}
                                    className="input font-bold py-4 border-none shadow-inner cursor-pointer"
                                    required
                                >
                                    <option value="">Select Target Job</option>
                                    {jobs.map((job) => (
                                        <option key={job._id} value={job._id}>
                                            {job.title}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-2">
                                <label className="input-label ml-1">Candidate Full Name</label>
                                <input
                                    type="text"
                                    value={uploadData.name}
                                    onChange={(e) => setUploadData({ ...uploadData, name: e.target.value })}
                                    className="input font-bold py-4 border-none shadow-inner"
                                    placeholder="e.g. Sarah Jenkins"
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="input-label ml-1">Professional Email</label>
                                <input
                                    type="email"
                                    value={uploadData.email}
                                    onChange={(e) => setUploadData({ ...uploadData, email: e.target.value })}
                                    className="input font-bold py-4 border-none shadow-inner"
                                    placeholder="sarah@example.com"
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="input-label ml-1">Document Source (CV/Resume) *</label>
                                <div className="relative">
                                    <input
                                        type="file"
                                        accept=".pdf,.docx,.txt"
                                        onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                                        className="input font-bold py-4 border-none shadow-inner pt-[13px] text-xs opacity-60 cursor-pointer"
                                        required
                                    />
                                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none opacity-40">
                                        📎
                                    </div>
                                </div>
                            </div>
                            <div className="flex gap-4 pt-6">
                                <button type="button" onClick={() => setShowUpload(false)} className="btn btn-secondary flex-1 py-4 font-black uppercase text-[10px] tracking-widest">
                                    Abort
                                </button>
                                <button type="submit" disabled={uploading} className="btn btn-primary flex-1 py-4 font-black uppercase text-[10px] tracking-widest shadow-xl shadow-blue-600/20">
                                    {uploading ? 'Processing...' : 'Execute Ingest'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default function CandidatesPage() {
    return (
        <Suspense fallback={<div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div></div>}>
            <CandidatesContent />
        </Suspense>
    );
}
