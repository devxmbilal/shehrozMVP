'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { publicApi } from '@/lib/api';
import { Job } from '@/types';
import toast, { Toaster } from 'react-hot-toast';

export default function PublicApplyPage() {
    const { id } = useParams();
    const router = useRouter();
    const [job, setJob] = useState<Job | null>(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [formData, setFormData] = useState({ name: '', email: '', phone: '' });
    const [file, setFile] = useState<File | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchJob = async () => {
            try {
                const res = await publicApi.getJob(id as string);
                setJob(res.data.job);
            } catch (error) {
                console.error('Failed to fetch job:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchJob();
    }, [id]);

    const handleApply = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file || !id) return;

        setSubmitting(true);
        setError(null);
        try {
            const data = new FormData();
            data.append('cv', file);
            data.append('name', formData.name);
            data.append('email', formData.email);
            data.append('phone', formData.phone);

            // Using the new automated endpoint
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/public/jobs/${id}/apply`, {
                method: 'POST',
                body: data,
            });

            const result = await res.json();
            if (!res.ok) {
                throw new Error(result.error || 'Failed to submit application');
            }
            const candidateId = result?.data?.candidateId || result?.candidateId;
            if (candidateId) {
                setSuccess(candidateId);
            } else {
                setSuccess('true');
            }
        } catch (error: any) {
            const message = error?.message || 'Something went wrong. Please try again.';
            console.error('Application failed:', error);
            setError(message);
            toast.error(message);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div className="flex items-center justify-center min-h-screen bg-slate-900"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div></div>;

    if (!job) return <div className="flex items-center justify-center min-h-screen bg-slate-900 text-white">Job not found.</div>;

    if (success) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-slate-900 p-4">
                <Toaster
                    position="top-right"
                    toastOptions={{
                        duration: 4000,
                        style: {
                            background: '#0f172a',
                            color: '#e2e8f0',
                            border: '1px solid rgba(148,163,184,0.2)',
                            borderRadius: '12px',
                            fontSize: '14px',
                            fontWeight: '600',
                        },
                        error: { iconTheme: { primary: '#ef4444', secondary: 'white' } },
                        success: { iconTheme: { primary: '#10b981', secondary: 'white' } },
                    }}
                />
                <div className="card max-w-lg w-full text-center py-12 animate-fadeIn">
                    <div className="text-6xl mb-6">🎉</div>
                    <h1 className="text-3xl font-bold text-white mb-4">Application Submitted!</h1>
                    <p className="text-slate-400 mb-8">
                        Thank you for office applying to the <span className="text-blue-400 font-semibold">{job.title}</span> position at <span className="text-white font-semibold">{(job.company as any).name}</span>.
                    </p>

                    <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-6 mb-8">
                        <h3 className="text-lg font-bold text-blue-400 mb-2">Next Step: Technical Assessment</h3>
                        <p className="text-slate-300 text-sm mb-6">
                            To speed up your application, please complete a short 15-minute technical assessment right now.
                        </p>
                        <button
                            onClick={() => router.push(`/assessment/test?id=${success}`)}
                            className="btn btn-primary w-full py-3"
                        >
                            Start Assessment Now
                        </button>
                    </div>

                    <p className="text-xs text-slate-500 italic">
                        If you prefer to take it later, we've sent a link to your email.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-950 py-12 px-4 sm:px-6 lg:px-8">
            <Toaster
                position="top-right"
                toastOptions={{
                    duration: 4000,
                    style: {
                        background: '#0f172a',
                        color: '#e2e8f0',
                        border: '1px solid rgba(148,163,184,0.2)',
                        borderRadius: '12px',
                        fontSize: '14px',
                        fontWeight: '600',
                    },
                    error: { iconTheme: { primary: '#ef4444', secondary: 'white' } },
                    success: { iconTheme: { primary: '#10b981', secondary: 'white' } },
                }}
            />
            <div className="max-w-2xl mx-auto">
                {/* Branding */}
                <div className="text-center mb-10">
                    <div className="inline-flex items-center px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm font-medium mb-6">
                        Join Our Team
                    </div>
                    <h1 className="text-4xl font-extrabold text-white tracking-tight sm:text-5xl">
                        {job.title}
                    </h1>
                    <p className="mt-4 text-xl text-slate-400">
                        {(job.company as any).name} &bull; {job.location}
                    </p>
                </div>

                <div className="card bg-slate-900/50 backdrop-blur-xl border-slate-800 shadow-2xl overflow-hidden">
                    <div className="p-8">
                        <form onSubmit={handleApply} className="space-y-6">
                            {error && (
                                <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-semibold">
                                    {error}
                                </div>
                            )}
                            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                                <div>
                                    <label className="input-label mb-2 block">Full Name</label>
                                    <input
                                        type="text"
                                        required
                                        className="input bg-slate-800/50 border-slate-700"
                                        placeholder="John Doe"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="input-label mb-2 block">Email Address</label>
                                    <input
                                        type="email"
                                        required
                                        className="input bg-slate-800/50 border-slate-700"
                                        placeholder="john@example.com"
                                        value={formData.email}
                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="input-label mb-2 block">Phone Number</label>
                                <input
                                    type="tel"
                                    className="input bg-slate-800/50 border-slate-700"
                                    placeholder="+1 (555) 000-0000"
                                    value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                />
                            </div>

                            <div>
                                <label className="input-label mb-2 block">Upload CV (PDF, DOCX, TXT)</label>
                                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-slate-700 border-dashed rounded-lg hover:border-blue-500/50 transition-colors">
                                    <div className="space-y-1 text-center">
                                        <svg className="mx-auto h-12 w-12 text-slate-500" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true">
                                            <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                        </svg>
                                        <div className="flex text-sm text-slate-400">
                                            <label className="relative cursor-pointer bg-transparent rounded-md font-medium text-blue-400 hover:text-blue-300 focus-within:outline-none">
                                                <span>Upload a file</span>
                                                <input
                                                    type="file"
                                                    required
                                                    className="sr-only"
                                                    accept=".pdf,.docx,.txt"
                                                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                                                />
                                            </label>
                                            <p className="pl-1">or drag and drop</p>
                                        </div>
                                        <p className="text-xs text-slate-500">PDF, DOCX up to 10MB</p>
                                        {file && <p className="text-sm text-blue-400 font-medium">{file.name}</p>}
                                    </div>
                                </div>
                            </div>

                            <div className="pt-4">
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="btn btn-primary w-full py-4 text-lg font-bold shadow-lg shadow-blue-500/20"
                                >
                                    {submitting ? (
                                        <div className="flex items-center justify-center">
                                            <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-white mr-3"></div>
                                            Submitting Application...
                                        </div>
                                    ) : 'Submit Application'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>

                <div className="mt-8 text-center text-slate-500 text-sm">
                    Protected by AI-Powered Intelligence &bull; SAHROS Recruitment Portals
                </div>
            </div>
        </div>
    );
}
