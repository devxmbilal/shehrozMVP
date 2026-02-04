'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { jobsApi } from '@/lib/api';
import {
    Sparkles,
    Upload,
    Download,
    Edit3,
    Save,
    X,
    Building2,
    Users,
    ArrowLeft,
    MapPin,
    FileText,
    Loader2
} from 'lucide-react';
import SearchableSelect from '@/components/SearchableSelect';
import JobDescriptionDisplay from '@/components/JobDescriptionDisplay';
import CandidateEvaluation from '@/components/CandidateEvaluation';

const industries = [
    "Technology", "Healthcare & Life Sciences", "Financial Services", "Banking",
    "Insurance", "Investment Management", "Private Equity", "Venture Capital",
    "Consulting", "Management Consulting", "Legal", "Real Estate",
    "Manufacturing", "Automotive", "Aerospace & Defense", "Energy & Utilities",
    "Oil & Gas", "Renewable Energy", "Telecommunications", "Media & Entertainment",
    "Retail & Consumer", "E-commerce", "Hospitality & Travel", "Education",
    "Non-Profit", "Government & Public Sector", "Transportation & Logistics",
    "Agriculture", "Mining", "Pharmaceuticals", "Biotechnology"
];

const seniorityLevels = [
    "Intern", "Entry-level", "Junior", "Mid-level",
    "Senior", "Lead", "Principal", "Manager",
    "Senior Manager", "Director", "Senior Director",
    "VP", "SVP", "EVP", "C-Suite"
];

const employmentTypes = [
    "Permanent", "Contract", "Consultant", "Freelance",
    "Part-Time", "Internship", "Temporary"
];

const orgStructures = [
    "Startup/Early Stage", "Scale-up", "SME/Mid-Market",
    "Multilateral/International Org",
    "Government/Public Sector",
    "Large Corporate/Conglomerate"
];

const orgSizes = [
    "1-50 employees",
    "51-200 employees",
    "201-500 employees",
    "501-1000 employees",
    "1000+ employees"
];

const usageTypes = ["Internal Corporate JD", "External Job Posting"];

const countries = [
    "Afghanistan", "Albania", "Algeria", "Argentina", "Australia", "Austria",
    "Bangladesh", "Belgium", "Brazil", "Canada", "China", "Colombia",
    "Czech Republic", "Denmark", "Egypt", "Finland", "France", "Germany",
    "Greece", "Hong Kong", "India", "Indonesia", "Ireland", "Israel", "Italy",
    "Japan", "Kenya", "Malaysia", "Mexico", "Netherlands", "New Zealand",
    "Nigeria", "Norway", "Pakistan", "Philippines", "Poland", "Portugal",
    "Qatar", "Russia", "Saudi Arabia", "Singapore", "South Africa", "South Korea",
    "Spain", "Sweden", "Switzerland", "Thailand", "Turkey", "UAE",
    "United Kingdom", "United States of America", "Vietnam"
].sort();

export default function EditJobPage() {
    const router = useRouter();
    const params = useParams();
    const jobId = params.id as string;
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [initialLoading, setInitialLoading] = useState(true);
    const [loading, setLoading] = useState(false);
    const [isParsing, setIsParsing] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [generatedJob, setGeneratedJob] = useState<any>(null);
    const [jobDescription, setJobDescription] = useState('');

    const [formData, setFormData] = useState({
        role: '',
        industry: '',
        seniority: 'Mid-level',
        orgStructure: 'Large Corporate/Conglomerate',
        orgSize: '501-1000 employees',
        employmentType: 'Permanent',
        usageType: 'Internal Corporate JD',
        country: 'Pakistan',
        state: '',
        city: '',
        status: 'DRAFT',
    });

    // Load existing job data
    useEffect(() => {
        fetchJob();
    }, [jobId]);

    const fetchJob = async () => {
        try {
            const res = await jobsApi.get(jobId);
            const job = res.data.job || res.data;

            setGeneratedJob({ job });
            setJobDescription(job.description || '');

            // Parse location
            const locationParts = (job.location || '').split(', ');
            const city = locationParts[0] || '';
            const state = locationParts[1] || '';
            const country = locationParts[2] || 'Pakistan';

            setFormData({
                role: job.title || '',
                industry: job.industry || '',
                seniority: job.seniority || 'Mid-level',
                orgStructure: job.orgStructure || 'Large Corporate/Conglomerate',
                orgSize: job.orgSize || '501-1000 employees',
                employmentType: job.employmentType || 'Permanent',
                usageType: job.usageType || 'Internal Corporate JD',
                country: country,
                state: state,
                city: city,
                status: job.status || 'DRAFT',
            });
        } catch (err) {
            setError('Failed to load job');
        } finally {
            setInitialLoading(false);
        }
    };

    const handleRegenerate = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        const location = `${formData.city}${formData.city ? ', ' : ''}${formData.state}${formData.state ? ', ' : ''}${formData.country}`;

        try {
            const res = await jobsApi.generateJD({
                ...formData,
                location
            });
            setJobDescription(res.data.job.description);
            setSuccess('Job description regenerated successfully!');
            setTimeout(() => setSuccess(''), 3000);

            // Scroll to results
            setTimeout(() => {
                document.getElementById('intelligence-results')?.scrollIntoView({ behavior: 'smooth' });
            }, 100);
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to regenerate job description');
        } finally {
            setLoading(false);
        }
    };

    const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setIsParsing(true);
        setError('');

        try {
            const formDataUpload = new FormData();
            formDataUpload.append('file', file);

            const res = await jobsApi.uploadJD(formDataUpload);
            const { parsedText, structured } = res.data;

            setJobDescription(parsedText);

            if (structured) {
                setFormData(prev => ({
                    ...prev,
                    role: structured.title || prev.role,
                    industry: structured.industry || prev.industry,
                    seniority: structured.seniority || prev.seniority
                }));
            }

            setSuccess('File uploaded and parsed successfully!');
            setTimeout(() => setSuccess(''), 3000);
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to parse file.');
        } finally {
            setIsParsing(false);
        }
    };

    const handleDownload = () => {
        if (!jobDescription) return;

        const header = "<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>Job Description</title></head><body>";
        const footer = "</body></html>";
        const processedContent = jobDescription.replace(/\n/g, '<br>');
        const sourceHTML = header + `<div style="font-family: 'Times New Roman', Times, serif; font-size: 11pt;">${processedContent}</div>` + footer;

        const blob = new Blob([sourceHTML], { type: 'application/msword' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${formData.role || 'Job'}_Description.doc`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleSave = async (status?: 'ACTIVE' | 'DRAFT') => {
        setLoading(true);
        setError('');

        const location = `${formData.city}${formData.city ? ', ' : ''}${formData.state}${formData.state ? ', ' : ''}${formData.country}`;

        try {
            await jobsApi.update(jobId, {
                title: formData.role,
                description: jobDescription,
                industry: formData.industry,
                seniority: formData.seniority,
                employmentType: formData.employmentType,
                location: location,
                status: status || formData.status,
            });
            setSuccess('Job updated successfully!');
            setTimeout(() => {
                router.push(`/jobs/${jobId}`);
            }, 1000);
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to update job');
        } finally {
            setLoading(false);
        }
    };

    const inputClasses = "w-full bg-slate-500/5 border border-slate-500/10 rounded-xl p-3 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none transition-all";
    const labelClasses = "block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 ml-1";

    if (initialLoading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="animate-fadeIn max-w-full mx-auto px-4 pb-20">
            {/* Header */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-12">
                <button onClick={() => router.back()} className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest opacity-40 hover:opacity-100 transition-opacity">
                    <ArrowLeft className="w-4 h-4" /> Back to Fleet
                </button>
                <div className="text-center md:text-right">
                    <h1 className="text-4xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>
                        Edit Job Configuration
                    </h1>
                    <p className="opacity-60 mt-1 font-medium italic">Modify or regenerate your job description</p>
                </div>
            </div>

            {error && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-500 px-6 py-4 rounded-2xl mb-8 font-bold text-xs uppercase tracking-widest animate-shake flex items-center gap-3">
                    <X className="w-5 h-5" /> {error}
                </div>
            )}

            {success && (
                <div className="bg-green-500/10 border border-green-500/20 text-green-500 px-6 py-4 rounded-2xl mb-8 font-bold text-xs uppercase tracking-widest flex items-center gap-3">
                    <Save className="w-5 h-5" /> {success}
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Left Column: Job Description Agent */}
                <div className="space-y-6">
                    <div className="card shadow-2xl p-8 border-none bg-slate-500/[0.02]">
                        <h2 className="text-lg font-black uppercase tracking-tight mb-8 flex items-center gap-3">
                            <div className="w-1.5 h-6 bg-blue-600 rounded-full"></div>
                            1. Job Description Agent
                        </h2>

                        <form onSubmit={handleRegenerate} className="space-y-6">
                            <div className="grid grid-cols-1 gap-6">
                                <div>
                                    <label className={labelClasses}>Position Title</label>
                                    <input
                                        type="text"
                                        value={formData.role}
                                        onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                        className={inputClasses}
                                        placeholder="E.G., SOFTWARE ARCHITECT"
                                        required
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <SearchableSelect
                                            label="Sector / Domain"
                                            options={industries}
                                            value={formData.industry}
                                            onChange={(val: string) => setFormData({ ...formData, industry: val })}
                                            placeholder="Select Sector"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <SearchableSelect
                                            label="Seniority Level"
                                            options={seniorityLevels}
                                            value={formData.seniority}
                                            onChange={(val: string) => setFormData({ ...formData, seniority: val })}
                                            placeholder="Select Level"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <SearchableSelect
                                            label="Employment Type"
                                            options={employmentTypes}
                                            value={formData.employmentType}
                                            onChange={(val: string) => setFormData({ ...formData, employmentType: val })}
                                            placeholder="Select type"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <SearchableSelect
                                            label="Structure"
                                            options={orgStructures}
                                            value={formData.orgStructure}
                                            onChange={(val: string) => setFormData({ ...formData, orgStructure: val })}
                                            placeholder="Select structure"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <SearchableSelect
                                            label="Org Size"
                                            options={orgSizes}
                                            value={formData.orgSize}
                                            onChange={(val: string) => setFormData({ ...formData, orgSize: val })}
                                            placeholder="Select size"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <SearchableSelect
                                            label="Usage Protocol"
                                            options={usageTypes}
                                            value={formData.usageType}
                                            onChange={(val: string) => setFormData({ ...formData, usageType: val })}
                                            placeholder="Select protocol"
                                        />
                                    </div>
                                </div>

                                <div className="p-4 bg-slate-500/5 rounded-2xl border border-slate-500/10 space-y-4">
                                    <label className={labelClasses}>Base Location</label>
                                    <div className="grid grid-cols-1 gap-3">
                                        <SearchableSelect
                                            options={countries}
                                            value={formData.country}
                                            onChange={(val: string) => setFormData({ ...formData, country: val })}
                                            placeholder="Select Country"
                                        />
                                        <div className="grid grid-cols-2 gap-3">
                                            <input
                                                type="text"
                                                value={formData.state}
                                                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                                                placeholder="State/Prov"
                                                className={`${inputClasses} text-xs`}
                                            />
                                            <input
                                                type="text"
                                                value={formData.city}
                                                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                                placeholder="City"
                                                className={`${inputClasses} text-xs`}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-col sm:flex-row gap-4 pt-6">
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="flex-1 btn btn-primary py-6 font-black uppercase text-[10px] tracking-widest shadow-xl shadow-blue-600/20 flex items-center justify-center gap-2"
                                >
                                    {loading ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                            Regenerating...
                                        </>
                                    ) : (
                                        <>
                                            <Sparkles className="w-4 h-4" /> Regenerate JD
                                        </>
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={isParsing}
                                    className="btn btn-secondary px-6 font-black uppercase text-[10px] flex items-center gap-2"
                                >
                                    <Upload className="w-4 h-4" /> Upload
                                </button>
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    onChange={handleFileUpload}
                                    accept=".txt,.md,.pdf,.doc,.docx"
                                    className="hidden"
                                />
                            </div>
                        </form>


                        {/* Intelligence Results */}
                        <div id="intelligence-results" className="mt-8">
                            <JobDescriptionDisplay
                                jobDescription={jobDescription}
                                formData={formData}
                                onDownload={handleDownload}
                                onUpdate={(newDesc) => setJobDescription(newDesc)}
                            />

                            {jobDescription && (
                                <div className="mt-6 flex gap-3 w-full">
                                    <button
                                        onClick={() => handleSave('DRAFT')}
                                        disabled={loading}
                                        className="flex-1 px-5 py-3 rounded-xl border border-slate-500/10 text-[10px] font-black uppercase tracking-widest hover:bg-slate-500/5 transition-colors"
                                    >
                                        Save as Draft
                                    </button>
                                    <button
                                        onClick={() => handleSave('ACTIVE')}
                                        disabled={loading}
                                        className="flex-1 px-8 py-3 rounded-xl bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest shadow-xl shadow-blue-600/20 hover:scale-[1.02] transition-transform flex items-center justify-center gap-2"
                                    >
                                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : '🚀'} Save & Deploy
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Right Column: Candidate Evaluation */}
                <div className="space-y-6">
                    <div className="card shadow-2xl p-8 border-none bg-slate-500/[0.02]">
                        <h2 className="text-lg font-black uppercase tracking-tight mb-8 flex items-center gap-3">
                            <div className="w-1.5 h-6 bg-indigo-600 rounded-full"></div>
                            2. Candidate Evaluation
                        </h2>

                        {jobDescription ? (
                            <CandidateEvaluation
                                job={generatedJob?.job}
                                jobDescription={jobDescription}
                                jobTitle={formData.role}
                            />
                        ) : (
                            <div className="flex flex-col items-center justify-center py-20 text-center opacity-40">
                                <FileText className="w-16 h-16 mb-4" />
                                <p className="text-sm font-bold">No Job Description Available</p>
                                <p className="text-xs opacity-60 mt-1">Generate or upload a JD to enable CV analysis</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
