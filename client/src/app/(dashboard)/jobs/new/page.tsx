'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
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
    Globe,
    ArrowLeft,
    FileText,
    CheckCircle2
} from 'lucide-react';
import SearchableSelect from '@/components/SearchableSelect';
import CandidateEvaluation from '@/components/CandidateEvaluation';

const industries = [
    'Information Technology',
    'Healthcare',
    'Finance and Banking',
    'Retail',
    'Manufacturing',
    'Education',
    'Marketing and Advertising',
    'Real Estate',
    'Hospitality',
    'Management Consulting',
    'Other',
].sort();

const employmentTypes = ["Permanent", "Contractual", "Freelance", "Part-time", "Internship", "Temporary", "Consultancy"];

const seniorityLevels = [
    "Entry-level",
    "Mid-level",
    "Senior-level",
    "Lead/Principal",
    "Managerial",
    "Executive (C-Suite/VP)"
];

const orgStructures = [
    "Startup",
    "Scale-up",
    "Small-to-Medium Enterprise (SME)",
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
    "Afghanistan", "Albania", "Algeria", "Andorra", "Angola", "Antigua and Barbuda", "Argentina", "Armenia", "Australia", "Austria",
    "Azerbaijan", "Bahamas", "Bahrain", "Bangladesh", "Barbados", "Belarus", "Belgium", "Belize", "Benin", "Bhutan", "Bolivia",
    "Bosnia and Herzegovina", "Botswana", "Brazil", "Brunei", "Bulgaria", "Burkina Faso", "Burundi", "Cabo Verde", "Cambodia",
    "Cameroon", "Canada", "Central African Republic", "Chad", "Chile", "China", "Colombia", "Comoros", "Congo", "Costa Rica",
    "Côte d'Ivoire", "Croatia", "Cuba", "Cyprus", "Czechia", "Denmark", "Djibouti", "Dominica", "Dominican Republic", "East Timor",
    "Ecuador", "Egypt", "El Salvador", "Equatorial Guinea", "Eritrea", "Estonia", "Eswatini", "Ethiopia", "Fiji", "Finland",
    "France", "Gabon", "Gambia", "Georgia", "Germany", "Ghana", "Greece", "Grenada", "Guatemala", "Guinea", "Guinea-Bissau",
    "Guyana", "Haiti", "Honduras", "Hungary", "Iceland", "India", "Indonesia", "Iran", "Iraq", "Ireland", "Israel", "Italy",
    "Jamaica", "Japan", "Jordan", "Kazakhstan", "Kenya", "Kiribati", "Kuwait", "Kyrgyzstan", "Laos", "Latvia", "Lebanon",
    "Lesotho", "Liberia", "Libya", "Liechtenstein", "Lithuania", "Luxembourg", "Madagascar", "Malawi", "Malaysia", "Maldives",
    "Mali", "Malta", "Marshall Islands", "Mauritania", "Mauritius", "Mexico", "Micronesia", "Moldova", "Monaco", "Mongolia",
    "Montenegro", "Morocco", "Mozambique", "Myanmar", "Namibia", "Nauru", "Nepal", "Netherlands", "New Zealand", "Nicaragua",
    "Niger", "Nigeria", "North Korea", "North Macedonia", "Norway", "Oman", "Pakistan", "Palau", "Palestine", "Panama",
    "Papua New Guinea", "Paraguay", "Peru", "Philippines", "Poland", "Portugal", "Qatar", "Romania", "Russia", "Rwanda",
    "Saint Kitts and Nevis", "Saint Lucia", "Saint Vincent and the Grenadines", "Samoa", "San Marino", "Sao Tome and Principe",
    "Saudi Arabia", "Senegal", "Serbia", "Seychelles", "Sierra Leone", "Singapore", "Slovakia", "Slovenia", "Solomon Islands",
    "Somalia", "South Africa", "South Korea", "South Sudan", "Spain", "Sri Lanka", "Sudan", "Suriname", "Sweden", "Switzerland",
    "Syria", "Taiwan", "Tajikistan", "Tanzania", "Thailand", "Togo", "Tonga", "Trinidad and Tobago", "Tunisia", "Turkey",
    "Turkmenistan", "Tuvalu", "Uganda", "Ukraine", "United Arab Emirates", "United Kingdom", "United States of America",
    "Uruguay", "Uzbekistan", "Vanuatu", "Vatican City", "Venezuela", "Vietnam", "Yemen", "Zambia", "Zimbabwe"
].sort();

export default function CreateJobPage() {
    const router = useRouter();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [loading, setLoading] = useState(false);
    const [isParsing, setIsParsing] = useState(false);
    const [error, setError] = useState('');
    const [isEditingJD, setIsEditingJD] = useState(false);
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
        coverImage: '',
        notificationEmail: '',
    });

    const handleGenerate = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        const location = `${formData.city}${formData.city ? ', ' : ''}${formData.state}${formData.state ? ', ' : ''}${formData.country}`;

        try {
            const res = await jobsApi.generateJD({
                ...formData,
                location
            });
            setGeneratedJob(res.data);
            setJobDescription(res.data.job.description);
            setIsEditingJD(false);

            // Smooth scroll to results
            setTimeout(() => {
                document.getElementById('intelligence-results')?.scrollIntoView({ behavior: 'smooth' });
            }, 100);
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to generate job description');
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
            const formData = new FormData();
            formData.append('file', file);

            const res = await jobsApi.uploadJD(formData);
            const { job, parsedText, structured } = res.data;

            setJobDescription(parsedText);
            setIsEditingJD(true);
            setGeneratedJob({ job });

            setFormData(prev => ({
                ...prev,
                role: structured?.title || job.title.toUpperCase(),
                industry: structured?.industry || prev.industry,
                seniority: structured?.seniority || prev.seniority
            }));

            // Smooth scroll to results
            setTimeout(() => {
                document.getElementById('intelligence-results')?.scrollIntoView({ behavior: 'smooth' });
            }, 100);
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to parse file. Please ensure it is a valid document.');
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

    const handlePublish = async (status: 'ACTIVE' | 'DRAFT') => {
        if (!generatedJob) return;
        setLoading(true);

        try {
            await jobsApi.update(generatedJob.job._id, {
                status,
                description: jobDescription
            });
            router.push(`/jobs/${generatedJob.job._id}`);
        } catch (err: any) {
            setError('Failed to update job status');
        } finally {
            setLoading(false);
        }
    };

    const inputClasses = "w-full bg-slate-500/5 border border-slate-500/10 rounded-xl p-3 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none transition-all";
    const labelClasses = "block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 ml-1";

    return (
        <div className="animate-fadeIn max-w-full mx-auto px-4 pb-20">
            {/* Header */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-12">
                <button onClick={() => router.back()} className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest opacity-40 hover:opacity-100 transition-opacity">
                    <ArrowLeft className="w-4 h-4" /> Back to Fleet
                </button>
                <div className="text-center md:text-right">
                    <h1 className="text-4xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>
                        Job Configuration Agent
                    </h1>
                    <p className="opacity-60 mt-1 font-medium italic">Architect your requirements using high-resolution intelligence</p>
                </div>
            </div>

            {error && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-500 px-6 py-4 rounded-2xl mb-8 font-bold text-xs uppercase tracking-widest animate-shake flex items-center gap-3">
                    <X className="w-5 h-5" /> {error}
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

                        <form onSubmit={handleGenerate} className="space-y-6">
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
                                            Generating...
                                        </>
                                    ) : (
                                        <>
                                            <Sparkles className="w-4 h-4" /> Architect Analysis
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

                        {/* Intelligence Results - now part of left column */}
                        <div id="intelligence-results" className="mt-8">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-sm font-black uppercase tracking-tight flex items-center gap-2 opacity-60">
                                    <div className="w-1 h-4 bg-emerald-500 rounded-full"></div>
                                    Output Document
                                </h3>
                                {jobDescription && (
                                    <button onClick={handleDownload} className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-blue-600 hover:opacity-70 transition-opacity">
                                        <Download className="w-4 h-4" /> Export (.doc)
                                    </button>
                                )}
                            </div>

                            <div className="relative group">
                                <textarea
                                    value={jobDescription}
                                    onChange={(e) => setJobDescription(e.target.value)}
                                    readOnly={!isEditingJD}
                                    placeholder="Intelligence output will materialize here after parameters are finalized..."
                                    className={`w-full min-h-[250px] rounded-2xl p-6 text-sm leading-relaxed font-medium transition-all resize-none shadow-inner border ${isEditingJD
                                        ? 'bg-white dark:bg-slate-900 border-blue-500 ring-4 ring-blue-500/10'
                                        : 'bg-slate-500/5 border-transparent'
                                        }`}
                                    style={{
                                        fontFamily: formData.usageType === 'External Job Posting' ? 'inherit' : "'Courier New', Courier, monospace",
                                        color: 'var(--text)'
                                    }}
                                />

                                {!jobDescription && (
                                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none opacity-20">
                                        <FileText className="w-12 h-12 mb-2" />
                                        <p className="text-[10px] font-black uppercase tracking-widest">Awaiting Simulation</p>
                                    </div>
                                )}

                                {jobDescription && (
                                    <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                                        {isEditingJD ? (
                                            <div className="flex gap-2">
                                                <button onClick={() => setIsEditingJD(false)} className="p-2 bg-slate-800 text-white rounded-lg shadow-lg hover:scale-110 transition-transform">
                                                    <X className="w-4 h-4" />
                                                </button>
                                                <button onClick={() => setIsEditingJD(false)} className="p-2 bg-blue-600 text-white rounded-lg shadow-lg hover:scale-110 transition-transform">
                                                    <CheckCircle2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        ) : (
                                            <button onClick={() => setIsEditingJD(true)} className="p-2 bg-slate-800/80 backdrop-blur-md text-white rounded-lg shadow-lg hover:scale-110 transition-transform border border-white/10">
                                                <Edit3 className="w-4 h-4" />
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>

                            {jobDescription && (
                                <div className="mt-6 pt-6 border-t border-slate-500/10 flex flex-col sm:flex-row items-center justify-between gap-4">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                                        <span className="text-[10px] font-black uppercase tracking-widest opacity-40">Ready for Deployment</span>
                                    </div>
                                    <div className="flex gap-3 w-full sm:w-auto">
                                        <button
                                            onClick={() => handlePublish('DRAFT')}
                                            disabled={loading}
                                            className="flex-1 sm:flex-none px-5 py-3 rounded-xl border border-slate-500/10 text-[10px] font-black uppercase tracking-widest hover:bg-slate-500/5 transition-colors"
                                        >
                                            Store Draft
                                        </button>
                                        <button
                                            onClick={() => handlePublish('ACTIVE')}
                                            disabled={loading}
                                            className="flex-1 sm:flex-none px-8 py-3 rounded-xl bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest shadow-xl shadow-blue-600/20 hover:scale-[1.02] transition-transform"
                                        >
                                            🚀 Deploy
                                        </button>
                                    </div>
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
                                jobDescription={jobDescription}
                                jobTitle={formData.role}
                            />
                        ) : (
                            <div className="flex flex-col items-center justify-center py-20 text-center opacity-40">
                                <FileText className="w-16 h-16 mb-4" />
                                <p className="text-sm font-bold">Generate a Job Description First</p>
                                <p className="text-xs opacity-60 mt-1">CV analysis will be enabled after JD generation</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

