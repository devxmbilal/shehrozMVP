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
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-white">
                    {step === 'form' ? 'Create New Job' : 'Review Job Description'}
                </h1>
                <p className="text-slate-400 mt-1">
                    {step === 'form'
                        ? 'Fill in the details and let AI generate a professional job description'
                        : 'Review and edit the AI-generated job description'}
                </p>
            </div>

            {error && (
                <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-3 rounded-lg mb-6">
                    {error}
                </div>
            )}

            {step === 'form' ? (
                <form onSubmit={handleGenerate} className="card">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="md:col-span-2">
                            <label className="input-label">Job Role / Title</label>
                            <input
                                type="text"
                                value={formData.role}
                                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                className="input"
                                placeholder="e.g. Senior Software Engineer"
                                required
                            />
                        </div>

                        <div>
                            <label className="input-label">Industry</label>
                            <select
                                value={formData.industry}
                                onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                                className="input"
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
                            <label className="input-label">Seniority Level</label>
                            <select
                                value={formData.seniority}
                                onChange={(e) => setFormData({ ...formData, seniority: e.target.value })}
                                className="input"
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
                            <label className="input-label">Organization Type (Optional)</label>
                            <input
                                type="text"
                                value={formData.orgType}
                                onChange={(e) => setFormData({ ...formData, orgType: e.target.value })}
                                className="input"
                                placeholder="e.g. Startup, Enterprise, Non-profit"
                            />
                        </div>

                        <div>
                            <label className="input-label">Location (Optional)</label>
                            <input
                                type="text"
                                value={formData.location}
                                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                                className="input"
                                placeholder="e.g. Remote, New York, London"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-4 mt-8">
                        <button type="button" onClick={() => router.back()} className="btn btn-ghost">
                            Cancel
                        </button>
                        <button type="submit" disabled={loading} className="btn btn-primary">
                            {loading ? (
                                <>
                                    <span className="animate-spin">⟳</span>
                                    Generating with AI...
                                </>
                            ) : (
                                <>✨ Generate Job Description</>
                            )}
                        </button>
                    </div>
                </form>
            ) : (
                <div className="space-y-6">
                    {/* Preview Card */}
                    <div className="card">
                        <div className="flex items-start justify-between mb-4">
                            <h2 className="text-2xl font-bold text-white">{generatedJob?.job.title}</h2>
                            <span className="badge badge-warning">DRAFT</span>
                        </div>

                        <div className="flex gap-2 mb-6 flex-wrap">
                            <span className="text-sm bg-slate-700 px-3 py-1 rounded">{generatedJob?.job.industry}</span>
                            <span className="text-sm bg-slate-700 px-3 py-1 rounded">{generatedJob?.job.seniority}</span>
                            {generatedJob?.job.location && (
                                <span className="text-sm bg-slate-700 px-3 py-1 rounded">{generatedJob?.job.location}</span>
                            )}
                        </div>

                        <div className="prose prose-invert max-w-none">
                            <pre className="whitespace-pre-wrap bg-slate-800 p-6 rounded-lg text-slate-300 text-sm font-sans leading-relaxed">
                                {generatedJob?.job.description}
                            </pre>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex justify-between">
                        <button onClick={() => setStep('form')} className="btn btn-ghost">
                            ← Back to Edit
                        </button>
                        <div className="flex gap-4">
                            <button
                                onClick={() => handlePublish('DRAFT')}
                                disabled={loading}
                                className="btn btn-secondary"
                            >
                                Save as Draft
                            </button>
                            <button
                                onClick={() => handlePublish('ACTIVE')}
                                disabled={loading}
                                className="btn btn-primary"
                            >
                                🚀 Publish Job
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
