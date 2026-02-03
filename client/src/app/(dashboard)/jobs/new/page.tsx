'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
    ArrowLeft,
    Sparkles,
    Briefcase,
    MapPin,
    Building2,
    Users,
    GraduationCap,
    Clock,
    FileText,
    Loader2,
    CheckCircle2,
    ChevronRight
} from 'lucide-react';
import { jobsApi } from '@/lib/api';

const INDUSTRIES = [
    'Technology', 'Finance', 'Healthcare', 'Manufacturing', 'Retail',
    'Education', 'Consulting', 'Media', 'Real Estate', 'Legal', 'Other'
];

const SENIORITY_LEVELS = [
    { value: 'Entry-level', label: 'Entry Level', desc: 'Fresh graduates, 0-2 years' },
    { value: 'Mid-level', label: 'Mid Level', desc: '3-5 years experience' },
    { value: 'Senior', label: 'Senior', desc: '5-8 years experience' },
    { value: 'Lead', label: 'Lead / Principal', desc: '8+ years, team leadership' },
    { value: 'Executive', label: 'Executive', desc: 'C-Level, VP, Director' },
];

const ORG_TYPES = [
    'Startup', 'SME', 'Large Corporate/Conglomerate', 'Government', 'NGO', 'Agency'
];

const ORG_SIZES = [
    '1-10 employees', '11-50 employees', '51-200 employees',
    '201-500 employees', '501-1000 employees', '1000+ employees'
];

const EMPLOYMENT_TYPES = [
    'Full-time', 'Part-time', 'Contract', 'Freelance', 'Internship'
];

const JD_TYPES = [
    { value: 'internal', label: 'Internal Corporate JD', desc: 'Formal, detailed' },
    { value: 'external', label: 'External Job Posting', desc: 'Marketing-focused' },
    { value: 'linkedin', label: 'LinkedIn Optimized', desc: 'Social-ready format' },
];

export default function NewJobPage() {
    const router = useRouter();
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const [formData, setFormData] = useState({
        title: '',
        industry: '',
        seniority: 'Mid-level',
        employmentType: 'Full-time',
        orgType: 'Large Corporate/Conglomerate',
        orgSize: '501-1000 employees',
        jdType: 'internal',
        location: '',
    });

    const [generatedJD, setGeneratedJD] = useState<any>(null);

    const handleGenerateJD = async () => {
        if (!formData.title || !formData.industry) {
            setError('Please fill in the Position Title and Industry');
            return;
        }

        setError('');
        setLoading(true);

        try {
            const res = await jobsApi.generateJD({
                role: formData.title,
                industry: formData.industry,
                seniority: formData.seniority,
                orgType: formData.orgType,
                location: formData.location,
            });

            setGeneratedJD(res.data);
            setStep(2);
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to generate JD. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleCreateJob = async () => {
        if (!generatedJD) return;

        setLoading(true);
        setError('');

        try {
            const jobData = {
                title: generatedJD.title || formData.title,
                description: generatedJD.description,
                industry: formData.industry,
                seniority: formData.seniority,
                location: formData.location,
                requirements: generatedJD.requirements,
                salaryRange: generatedJD.salaryRange,
                status: 'DRAFT',
            };

            const res = await jobsApi.create(jobData);
            router.push(`/jobs/${res.data.job._id}`);
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to create job');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="animate-fadeIn max-w-7xl mx-auto pb-20">
            {/* Header */}
            <div className="mb-12">
                <button
                    onClick={() => router.back()}
                    className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40 hover:opacity-100 transition-opacity flex items-center gap-2 mb-6"
                >
                    <ArrowLeft className="w-4 h-4" /> Back to Jobs
                </button>
                <div className="flex items-center gap-6">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-2xl shadow-blue-600/30">
                        <Sparkles className="w-8 h-8 text-white" />
                    </div>
                    <div>
                        <h1 className="text-4xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>
                            AI Job <span className="text-blue-600">Architect</span>
                        </h1>
                        <p className="opacity-40 mt-1 font-black uppercase text-[10px] tracking-[0.3em]">
                            Generate intelligent job descriptions with AI precision
                        </p>
                    </div>
                </div>
            </div>

            {/* Progress Steps */}
            <div className="flex items-center gap-4 mb-12">
                {[
                    { num: 1, label: 'Configure Parameters' },
                    { num: 2, label: 'Review & Deploy' },
                ].map((s, i) => (
                    <div key={s.num} className="flex items-center gap-4">
                        <div className={`flex items-center gap-3 px-5 py-3 rounded-xl transition-all ${step >= s.num
                                ? 'bg-blue-600/10 border border-blue-600/20'
                                : 'bg-slate-500/5 border border-slate-500/10 opacity-40'
                            }`}>
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-sm ${step > s.num
                                    ? 'bg-green-600 text-white'
                                    : step === s.num
                                        ? 'bg-blue-600 text-white'
                                        : 'bg-slate-500/20'
                                }`}>
                                {step > s.num ? <CheckCircle2 className="w-4 h-4" /> : s.num}
                            </div>
                            <span className={`text-[10px] font-black uppercase tracking-widest ${step >= s.num ? 'text-blue-600' : ''
                                }`}>{s.label}</span>
                        </div>
                        {i < 1 && <ChevronRight className="w-5 h-5 opacity-20" />}
                    </div>
                ))}
            </div>

            {error && (
                <div className="mb-8 p-5 bg-red-600/10 border border-red-600/30 rounded-xl">
                    <p className="text-red-600 font-bold text-sm">{error}</p>
                </div>
            )}

            {step === 1 && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                    {/* Left: Form */}
                    <div className="space-y-8">
                        {/* Position Title Card */}
                        <div className="card shadow-2xl p-8 border-none bg-slate-500/[0.02]">
                            <div className="flex items-center gap-4 mb-6">
                                <div className="w-12 h-12 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-600">
                                    <Briefcase className="w-6 h-6" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>Position Details</h2>
                                    <p className="text-[9px] font-black uppercase tracking-widest opacity-30">Core job information</p>
                                </div>
                            </div>

                            <div className="space-y-5">
                                <div>
                                    <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Position Title *</label>
                                    <input
                                        type="text"
                                        value={formData.title}
                                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                        className="input"
                                        placeholder="e.g., Senior Software Engineer"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Industry *</label>
                                        <select
                                            value={formData.industry}
                                            onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                                            className="input cursor-pointer"
                                        >
                                            <option value="">Select Industry</option>
                                            {INDUSTRIES.map(ind => (
                                                <option key={ind} value={ind}>{ind}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Location</label>
                                        <input
                                            type="text"
                                            value={formData.location}
                                            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                                            className="input"
                                            placeholder="e.g., Remote / New York"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Seniority Card */}
                        <div className="card shadow-2xl p-8 border-none bg-slate-500/[0.02]">
                            <div className="flex items-center gap-4 mb-6">
                                <div className="w-12 h-12 rounded-xl bg-indigo-600/10 flex items-center justify-center text-indigo-600">
                                    <GraduationCap className="w-6 h-6" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>Experience Level</h2>
                                    <p className="text-[9px] font-black uppercase tracking-widest opacity-30">Target candidate seniority</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                {SENIORITY_LEVELS.map(level => (
                                    <button
                                        key={level.value}
                                        onClick={() => setFormData({ ...formData, seniority: level.value })}
                                        className={`p-4 rounded-xl border-2 text-left transition-all ${formData.seniority === level.value
                                                ? 'border-blue-600 bg-blue-600/5'
                                                : 'border-slate-500/10 hover:border-slate-500/20'
                                            }`}
                                    >
                                        <p className={`text-xs font-black uppercase tracking-wide ${formData.seniority === level.value ? 'text-blue-600' : ''
                                            }`} style={{ color: formData.seniority !== level.value ? 'var(--text)' : undefined }}>
                                            {level.label}
                                        </p>
                                        <p className="text-[9px] font-bold opacity-40 mt-1">{level.desc}</p>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Organization Card */}
                        <div className="card shadow-2xl p-8 border-none bg-slate-500/[0.02]">
                            <div className="flex items-center gap-4 mb-6">
                                <div className="w-12 h-12 rounded-xl bg-purple-600/10 flex items-center justify-center text-purple-600">
                                    <Building2 className="w-6 h-6" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>Organization Profile</h2>
                                    <p className="text-[9px] font-black uppercase tracking-widest opacity-30">Company characteristics</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Organization Type</label>
                                    <select
                                        value={formData.orgType}
                                        onChange={(e) => setFormData({ ...formData, orgType: e.target.value })}
                                        className="input cursor-pointer"
                                    >
                                        {ORG_TYPES.map(type => (
                                            <option key={type} value={type}>{type}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Company Size</label>
                                    <select
                                        value={formData.orgSize}
                                        onChange={(e) => setFormData({ ...formData, orgSize: e.target.value })}
                                        className="input cursor-pointer"
                                    >
                                        {ORG_SIZES.map(size => (
                                            <option key={size} value={size}>{size}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Employment Type</label>
                                    <select
                                        value={formData.employmentType}
                                        onChange={(e) => setFormData({ ...formData, employmentType: e.target.value })}
                                        className="input cursor-pointer"
                                    >
                                        {EMPLOYMENT_TYPES.map(type => (
                                            <option key={type} value={type}>{type}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="input-label text-[9px] tracking-[0.3em] opacity-40">JD Format</label>
                                    <select
                                        value={formData.jdType}
                                        onChange={(e) => setFormData({ ...formData, jdType: e.target.value })}
                                        className="input cursor-pointer"
                                    >
                                        {JD_TYPES.map(type => (
                                            <option key={type.value} value={type.value}>{type.label}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Generate Button */}
                        <button
                            onClick={handleGenerateJD}
                            disabled={loading || !formData.title || !formData.industry}
                            className="w-full p-5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black uppercase text-[11px] tracking-[0.2em] shadow-2xl shadow-blue-600/30 hover:shadow-blue-600/50 hover:scale-[1.01] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                    AI is crafting your JD...
                                </>
                            ) : (
                                <>
                                    <Sparkles className="w-5 h-5" />
                                    Generate Job Description
                                </>
                            )}
                        </button>
                    </div>

                    {/* Right: Preview Panel */}
                    <div className="card shadow-2xl p-10 border-none bg-gradient-to-br from-slate-500/[0.02] to-blue-600/[0.02] relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/5 rounded-full blur-3xl -mr-32 -mt-32"></div>

                        <div className="relative">
                            <div className="flex items-center gap-4 mb-8">
                                <div className="w-12 h-12 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-600">
                                    <FileText className="w-6 h-6" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>AI Preview</h2>
                                    <p className="text-[9px] font-black uppercase tracking-widest opacity-30">Generated output will appear here</p>
                                </div>
                            </div>

                            <div className="min-h-[400px] flex flex-col items-center justify-center text-center py-16">
                                <div className="w-24 h-24 rounded-3xl bg-blue-600/5 flex items-center justify-center mb-8 shadow-xl shadow-blue-600/5">
                                    <Sparkles className="w-10 h-10 text-blue-600/40" />
                                </div>
                                <h3 className="text-xl font-black uppercase tracking-tight opacity-30" style={{ color: 'var(--text)' }}>
                                    Awaiting Parameters
                                </h3>
                                <p className="opacity-20 text-sm font-bold mt-3 max-w-sm italic">
                                    Fill in the job details on the left and click "Generate" to create an AI-powered job description.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {step === 2 && generatedJD && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                    {/* JD Preview */}
                    <div className="lg:col-span-2 card shadow-2xl p-10 border-none bg-slate-500/[0.02]">
                        <div className="flex items-center justify-between mb-8">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-xl bg-green-600/10 flex items-center justify-center text-green-600">
                                    <CheckCircle2 className="w-6 h-6" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>Generated Job Description</h2>
                                    <p className="text-[9px] font-black uppercase tracking-widest opacity-30">Review and customize before deploying</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setStep(1)}
                                className="text-[10px] font-black uppercase tracking-widest text-blue-600 hover:underline"
                            >
                                ← Edit Parameters
                            </button>
                        </div>

                        <div className="space-y-8">
                            <div>
                                <h3 className="text-2xl font-black uppercase tracking-tight mb-4" style={{ color: 'var(--text)' }}>
                                    {generatedJD.title || formData.title}
                                </h3>
                                <div className="flex flex-wrap gap-2 mb-6">
                                    <span className="text-[9px] font-black px-3 py-1.5 rounded-lg bg-blue-600/10 text-blue-600 uppercase tracking-widest">
                                        {formData.industry}
                                    </span>
                                    <span className="text-[9px] font-black px-3 py-1.5 rounded-lg bg-indigo-600/10 text-indigo-600 uppercase tracking-widest">
                                        {formData.seniority}
                                    </span>
                                    {formData.location && (
                                        <span className="text-[9px] font-black px-3 py-1.5 rounded-lg bg-slate-500/10 uppercase tracking-widest opacity-60">
                                            {formData.location}
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div>
                                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40 mb-4">Description</h4>
                                <p className="text-sm leading-relaxed opacity-80" style={{ color: 'var(--text)' }}>
                                    {generatedJD.description}
                                </p>
                            </div>

                            {generatedJD.requirements && (
                                <div>
                                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40 mb-4">Requirements</h4>
                                    <div className="grid grid-cols-2 gap-4">
                                        {generatedJD.requirements.education && (
                                            <div className="p-4 rounded-xl bg-slate-500/5">
                                                <p className="text-[9px] font-black uppercase tracking-widest opacity-40 mb-2">Education</p>
                                                <p className="text-sm font-bold" style={{ color: 'var(--text)' }}>{generatedJD.requirements.education}</p>
                                            </div>
                                        )}
                                        {generatedJD.requirements.experience && (
                                            <div className="p-4 rounded-xl bg-slate-500/5">
                                                <p className="text-[9px] font-black uppercase tracking-widest opacity-40 mb-2">Experience</p>
                                                <p className="text-sm font-bold" style={{ color: 'var(--text)' }}>{generatedJD.requirements.experience}</p>
                                            </div>
                                        )}
                                    </div>
                                    {generatedJD.requirements.skills && generatedJD.requirements.skills.length > 0 && (
                                        <div className="mt-4">
                                            <p className="text-[9px] font-black uppercase tracking-widest opacity-40 mb-3">Required Skills</p>
                                            <div className="flex flex-wrap gap-2">
                                                {generatedJD.requirements.skills.map((skill: string, idx: number) => (
                                                    <span key={idx} className="text-[9px] font-black px-3 py-1.5 rounded-lg bg-blue-600/5 text-blue-600 uppercase tracking-wide">
                                                        {skill}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {generatedJD.salaryRange && (
                                <div className="p-5 rounded-2xl bg-green-600/5 border border-green-600/10">
                                    <p className="text-[9px] font-black uppercase tracking-widest text-green-600 mb-2">Salary Range</p>
                                    <p className="text-lg font-black" style={{ color: 'var(--text)' }}>{generatedJD.salaryRange}</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Action Panel */}
                    <div className="space-y-6">
                        <div className="card shadow-2xl p-8 border-none bg-gradient-to-br from-blue-600/5 to-indigo-600/5">
                            <h3 className="text-sm font-black uppercase tracking-widest mb-6" style={{ color: 'var(--text)' }}>Deploy Job</h3>
                            <p className="text-xs opacity-60 mb-8 leading-relaxed">
                                Your AI-generated job description is ready. Deploy it as a draft to review, or publish directly to start receiving applications.
                            </p>
                            <button
                                onClick={handleCreateJob}
                                disabled={loading}
                                className="w-full p-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black uppercase text-[10px] tracking-widest shadow-xl shadow-blue-600/20 hover:scale-[1.02] transition-transform disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        Deploying...
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle2 className="w-4 h-4" />
                                        Create as Draft
                                    </>
                                )}
                            </button>
                        </div>

                        <div className="card shadow-xl p-6 border-none bg-slate-500/[0.02]">
                            <h4 className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-4">Quick Stats</h4>
                            <div className="space-y-3">
                                <div className="flex justify-between items-center">
                                    <span className="text-xs opacity-60">Industry</span>
                                    <span className="text-xs font-black" style={{ color: 'var(--text)' }}>{formData.industry}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-xs opacity-60">Seniority</span>
                                    <span className="text-xs font-black" style={{ color: 'var(--text)' }}>{formData.seniority}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-xs opacity-60">Type</span>
                                    <span className="text-xs font-black" style={{ color: 'var(--text)' }}>{formData.employmentType}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-xs opacity-60">Organization</span>
                                    <span className="text-xs font-black" style={{ color: 'var(--text)' }}>{formData.orgType}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
