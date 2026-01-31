'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { jobsApi } from '@/lib/api';

const industries = [
    'Technology',
    'Healthcare',
    'Finance',
    'Manufacturing',
    'Retail',
    'Education',
    'Marketing',
    'Legal',
    'Engineering',
    'Other',
];

const seniorityLevels = [
    'Entry Level',
    'Junior',
    'Mid-Level',
    'Senior',
    'Lead',
    'Manager',
    'Director',
    'VP',
    'C-Level',
];

export default function CreateJobPage() {
    const router = useRouter();
    const [step, setStep] = useState<'form' | 'preview'>('form');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [formData, setFormData] = useState({
        role: '',
        industry: '',
        seniority: '',
        orgType: '',
        location: '',
        coverImage: '',
        notificationEmail: '',
    });
    const [generatedJob, setGeneratedJob] = useState<any>(null);

    const handleGenerate = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const res = await jobsApi.generateJD(formData);
            setGeneratedJob(res.data);
            setStep('preview');
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to generate job description');
        } finally {
            setLoading(false);
        }
    };

    const handlePublish = async (status: 'ACTIVE' | 'DRAFT') => {
        if (!generatedJob) return;
        setLoading(true);

        try {
            await jobsApi.update(generatedJob.job._id, { status });
            router.push(`/jobs/${generatedJob.job._id}`);
        } catch (err: any) {
            setError('Failed to update job status');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="animate-fadeIn max-w-4xl mx-auto">
            {/* Header */}
            <div className="mb-10 text-center">
                <h1 className="text-4xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>
                    {step === 'form' ? 'Design New Role' : 'Review Vetting Document'}
                </h1>
                <p className="opacity-60 mt-2 font-medium italic">
                    {step === 'form'
                        ? 'Define your ideal candidate profile and let our AI architect the job description.'
                        : 'Your professional job description is ready for review and deployment.'}
                </p>
            </div>

            {error && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-500 px-6 py-4 rounded-2xl mb-8 font-bold text-xs uppercase tracking-widest animate-shake">
                    {error}
                </div>
            )}

            {step === 'form' ? (
                <form onSubmit={handleGenerate} className="card shadow-2xl p-10">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="md:col-span-2">
                            <label className="input-label mb-2">Target Job Title</label>
                            <input
                                type="text"
                                value={formData.role}
                                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                className="input py-4 font-bold"
                                placeholder="e.g. Principal Product Designer"
                                required
                            />
                        </div>

                        <div>
                            <label className="input-label mb-2">Industry Sector</label>
                            <select
                                value={formData.industry}
                                onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                                className="input py-4 font-bold"
                                required
                            >
                                <option value="">Select industry</option>
                                {industries.map((ind) => (
                                    <option key={ind} value={ind}>
                                        {ind}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="input-label mb-2">Desired Seniority</label>
                            <select
                                value={formData.seniority}
                                onChange={(e) => setFormData({ ...formData, seniority: e.target.value })}
                                className="input py-4 font-bold"
                                required
                            >
                                <option value="">Select seniority</option>
                                {seniorityLevels.map((level) => (
                                    <option key={level} value={level}>
                                        {level}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="input-label mb-2">Organization Structure</label>
                            <input
                                type="text"
                                value={formData.orgType}
                                onChange={(e) => setFormData({ ...formData, orgType: e.target.value })}
                                className="input py-4 font-bold"
                                placeholder="e.g. High-Growth Startup"
                            />
                        </div>

                        <div>
                            <label className="input-label mb-2">Workplace Location</label>
                            <input
                                type="text"
                                value={formData.location}
                                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                                className="input py-4 font-bold"
                                placeholder="e.g. Hybrid / London, UK"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="input-label mb-2">
                                Job Cover Image URL <span className="text-slate-400 text-[9px]">(Optional)</span>
                            </label>
                            <input
                                type="url"
                                value={formData.coverImage}
                                onChange={(e) => setFormData({ ...formData, coverImage: e.target.value })}
                                className="input py-4 font-bold"
                                placeholder="e.g. https://example.com/job-banner.jpg"
                            />
                            <p className="text-[10px] opacity-40 mt-2">Add an image URL to display with your job posting</p>
                        </div>

                        <div className="md:col-span-2">
                            <label className="input-label mb-2">
                                Notification Email <span className="text-slate-400 text-[9px]">(Optional)</span>
                            </label>
                            <input
                                type="email"
                                value={formData.notificationEmail}
                                onChange={(e) => setFormData({ ...formData, notificationEmail: e.target.value })}
                                className="input py-4 font-bold"
                                placeholder="e.g. hr@yourcompany.com"
                            />
                            <p className="text-[10px] opacity-40 mt-2">Receive email notifications when candidates apply for this job</p>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row justify-end gap-4 mt-12 pt-8 border-t" style={{ borderColor: 'var(--surface-border)' }}>
                        <button type="button" onClick={() => router.back()} className="btn btn-secondary px-8 font-black uppercase text-[10px]">
                            Discard
                        </button>
                        <button type="submit" disabled={loading} className="btn btn-primary px-8 font-black uppercase text-[10px] shadow-xl shadow-blue-600/20">
                            {loading ? (
                                <span className="flex items-center gap-2">
                                    <span className="animate-spin">⟳</span>
                                    AI Architect at work...
                                </span>
                            ) : (
                                <>✨ Architect Role Description</>
                            )}
                        </button>
                    </div>
                </form>
            ) : (
                <div className="space-y-8">
                    {/* Preview Card */}
                    <div className="card shadow-2xl p-10">
                        <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
                            <div>
                                <h2 className="text-3xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>{generatedJob?.job.title}</h2>
                                <div className="flex gap-2 mt-4 flex-wrap">
                                    <span className="text-[10px] font-black px-2 py-1 rounded bg-slate-500/5 opacity-60 uppercase">{generatedJob?.job.industry}</span>
                                    <span className="text-[10px] font-black px-2 py-1 rounded bg-slate-500/5 opacity-60 uppercase">{generatedJob?.job.seniority}</span>
                                    {generatedJob?.job.location && (
                                        <span className="text-[10px] font-black px-2 py-1 rounded bg-slate-500/5 opacity-60 uppercase">{generatedJob?.job.location}</span>
                                    )}
                                </div>
                            </div>
                            <span className="badge badge-warning text-[10px] font-black py-2 px-4 shadow-lg shadow-yellow-500/10 uppercase">Draft Mode</span>
                        </div>

                        <div className="prose max-w-none">
                            <pre className="whitespace-pre-wrap p-8 rounded-2xl text-base font-medium leading-relaxed font-sans shadow-inner border"
                                style={{ background: 'var(--surface-hover)', borderColor: 'var(--surface-border)', color: 'var(--text)' }}>
                                {generatedJob?.job.description}
                            </pre>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-6 p-6 rounded-2xl bg-slate-500/5">
                        <button onClick={() => setStep('form')} className="btn btn-secondary font-black uppercase text-[10px] tracking-widest">
                            ← Refine Details
                        </button>
                        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
                            <button
                                onClick={() => handlePublish('DRAFT')}
                                disabled={loading}
                                className="btn btn-ghost font-black uppercase text-[10px] tracking-widest border border-slate-500/10"
                            >
                                Store as Draft
                            </button>
                            <button
                                onClick={() => handlePublish('ACTIVE')}
                                disabled={loading}
                                className="btn btn-primary font-black uppercase text-[10px] tracking-widest shadow-xl shadow-blue-600/20 px-8"
                            >
                                🚀 Deploy Post
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
