'use client';

import { useEffect, useState, useCallback } from 'react';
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

export default function CandidatesPage() {
    const searchParams = useSearchParams();
    const jobIdParam = searchParams.get('jobId');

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
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white">Candidates</h1>
                    <p className="text-slate-400 mt-1">Manage your candidate pipeline</p>
                </div>
                <button onClick={() => setShowUpload(true)} className="btn btn-primary" disabled={!selectedJob}>
                    + Upload CV
                </button>
            </div>

            {/* Filters */}
            <div className="flex gap-4 mb-6 flex-wrap">
                <select
                    value={selectedJob}
                    onChange={(e) => setSelectedJob(e.target.value)}
                    className="input w-64"
                >
                    <option value="">All Jobs</option>
                    {jobs.map((job) => (
                        <option key={job._id} value={job._id}>
                            {job.title}
                        </option>
                    ))}
                </select>

                <select
                    value={stageFilter}
                    onChange={(e) => setStageFilter(e.target.value)}
                    className="input w-48"
                >
                    <option value="">All Stages</option>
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
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
                </div>
            ) : candidates.length === 0 ? (
                <div className="card text-center py-16">
                    <span className="text-6xl mb-4 block">👥</span>
                    <h3 className="text-xl font-semibold mb-2">No candidates found</h3>
                    <p className="text-slate-400 mb-6">Upload CVs to start screening</p>
                </div>
            ) : (
                <div className="card overflow-hidden p-0">
                    <table className="w-full">
                        <thead className="bg-slate-700/50">
                            <tr>
                                <th className="text-left p-4 text-slate-300 font-medium">Candidate</th>
                                <th className="text-left p-4 text-slate-300 font-medium">Score</th>
                                <th className="text-left p-4 text-slate-300 font-medium">Stage</th>
                                <th className="text-left p-4 text-slate-300 font-medium">Source</th>
                                <th className="text-right p-4 text-slate-300 font-medium">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {candidates.map((candidate) => (
                                <tr key={candidate._id} className="border-t border-slate-700/50 hover:bg-slate-700/20">
                                    <td className="p-4">
                                        <Link href={`/candidates/${candidate._id}`} className="block">
                                            <p className="font-medium text-white hover:text-blue-400">{candidate.name}</p>
                                            <p className="text-sm text-slate-400">{candidate.email}</p>
                                        </Link>
                                    </td>
                                    <td className="p-4">
                                        {candidate.compatibilityScore !== undefined ? (
                                            <span
                                                className={`text-lg font-bold ${candidate.compatibilityScore >= 80
                                                        ? 'text-green-400'
                                                        : candidate.compatibilityScore >= 60
                                                            ? 'text-yellow-400'
                                                            : 'text-red-400'
                                                    }`}
                                            >
                                                {candidate.compatibilityScore}%
                                            </span>
                                        ) : (
                                            <span className="text-slate-500">—</span>
                                        )}
                                    </td>
                                    <td className="p-4">
                                        <span className={`badge ${stageColors[candidate.stage]}`}>
                                            {candidate.stage.replace('_', ' ')}
                                        </span>
                                    </td>
                                    <td className="p-4 text-slate-400 capitalize">{candidate.source}</td>
                                    <td className="p-4 text-right">
                                        {!candidate.compatibilityScore && (
                                            <button
                                                onClick={() => handleAnalyze(candidate._id)}
                                                className="btn btn-secondary py-1 px-3 text-sm"
                                            >
                                                🔍 Analyze
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Upload Modal */}
            {showUpload && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="card w-full max-w-md animate-fadeIn">
                        <h2 className="text-xl font-semibold mb-4">Upload CV</h2>
                        <form onSubmit={handleUpload} className="space-y-4">
                            <div>
                                <label className="input-label">Name</label>
                                <input
                                    type="text"
                                    value={uploadData.name}
                                    onChange={(e) => setUploadData({ ...uploadData, name: e.target.value })}
                                    className="input"
                                    required
                                />
                            </div>
                            <div>
                                <label className="input-label">Email</label>
                                <input
                                    type="email"
                                    value={uploadData.email}
                                    onChange={(e) => setUploadData({ ...uploadData, email: e.target.value })}
                                    className="input"
                                    required
                                />
                            </div>
                            <div>
                                <label className="input-label">Phone (Optional)</label>
                                <input
                                    type="tel"
                                    value={uploadData.phone}
                                    onChange={(e) => setUploadData({ ...uploadData, phone: e.target.value })}
                                    className="input"
                                />
                            </div>
                            <div>
                                <label className="input-label">CV File (PDF, DOCX, TXT)</label>
                                <input
                                    type="file"
                                    accept=".pdf,.docx,.txt"
                                    onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                                    className="input"
                                    required
                                />
                            </div>
                            <div className="flex justify-end gap-3 mt-6">
                                <button type="button" onClick={() => setShowUpload(false)} className="btn btn-ghost">
                                    Cancel
                                </button>
                                <button type="submit" disabled={uploading} className="btn btn-primary">
                                    {uploading ? 'Uploading...' : 'Upload'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
