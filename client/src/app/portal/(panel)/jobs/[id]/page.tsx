'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Building2, MapPin, Clock, Briefcase, Check, Send, X, Upload, FileText, User, Mail, Phone, Sparkles, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

interface Job {
    _id: string;
    title: string;
    description: string;
    industry: string;
    seniority: string;
    location?: string;
    salaryRange?: string;
    requirements?: {
        skills?: string[];
        experience?: string[];
        education?: string[];
    };
    skills?: string[];
    aiGeneratedQuestions?: string[];
    createdAt: string;
    company: {
        _id: string;
        name: string;
        logo?: string;
        primaryColor?: string;
    };
}

interface ApplicationResult {
    applicationId: string;
    jobTitle: string;
    companyName: string;
    status: string;
}

export default function JobDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [job, setJob] = useState<Job | null>(null);
    const [loading, setLoading] = useState(true);
    const [showApplyModal, setShowApplyModal] = useState(false);
    const [applying, setApplying] = useState(false);
    const [applied, setApplied] = useState(false);
    const [error, setError] = useState('');
    const [applicationResult, setApplicationResult] = useState<ApplicationResult | null>(null);

    // Form fields
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        coverLetter: ''
    });
    const [cvFile, setCvFile] = useState<File | null>(null);

    useEffect(() => {
        const fetchJob = async () => {
            try {
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/public/jobs/${params.id}`);
                const data = await res.json();
                setJob(data.job);

                // Pre-fill from local storage if logged in
                const userData = localStorage.getItem('candidateUser');
                if (userData) {
                    const user = JSON.parse(userData);
                    setFormData(prev => ({
                        ...prev,
                        name: user.name || '',
                        email: user.email || '',
                        phone: user.phone || ''
                    }));
                }
            } catch (error) {
                console.error('Failed to fetch job:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchJob();
    }, [params.id]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            // Check file type
            const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
            if (!allowedTypes.includes(file.type)) {
                const msg = 'Please upload a PDF, DOC, or DOCX file';
                setError(msg);
                toast.error(msg);
                return;
            }
            // Check file size (max 10MB)
            if (file.size > 10 * 1024 * 1024) {
                const msg = 'File size must be less than 10MB';
                setError(msg);
                toast.error(msg);
                return;
            }
            setCvFile(file);
            setError('');
        }
    };

    const handleApply = async () => {
        setError('');

        // Validation
        if (!formData.name.trim()) {
            const msg = 'Please enter your full name';
            setError(msg);
            toast.error(msg);
            return;
        }
        if (!formData.email.trim() || !formData.email.includes('@')) {
            const msg = 'Please enter a valid email address';
            setError(msg);
            toast.error(msg);
            return;
        }
        if (!cvFile) {
            const msg = 'Please upload your CV/Resume';
            setError(msg);
            toast.error(msg);
            return;
        }

        setApplying(true);

        try {
            const submitData = new FormData();
            submitData.append('name', formData.name.trim());
            submitData.append('email', formData.email.trim());
            submitData.append('phone', formData.phone.trim());
            submitData.append('coverLetter', formData.coverLetter.trim());
            submitData.append('cv', cvFile);

            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/public/jobs/${params.id}/apply`, {
                method: 'POST',
                body: submitData,
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to submit application');
            }

            setApplicationResult({
                applicationId: data.data.applicationId,
                jobTitle: data.data.jobTitle,
                companyName: data.data.companyName,
                status: data.data.status
            });
            setApplied(true);
            setShowApplyModal(false);
        } catch (err: any) {
            const msg = err.message || 'Failed to submit application';
            setError(msg);
            toast.error(msg);
        } finally {
            setApplying(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    if (!job) {
        return (
            <div className="text-center py-20">
                <p className="opacity-30 font-black uppercase text-[10px] tracking-widest italic">Job not found</p>
            </div>
        );
    }

    return (
        <div className="animate-fadeIn max-w-4xl mx-auto">
            {/* Back button */}
            <button
                onClick={() => router.back()}
                className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40 hover:opacity-100 transition-opacity flex items-center gap-2 mb-8"
            >
                <ArrowLeft className="w-4 h-4" />
                Back to Jobs
            </button>

            {/* Success Message */}
            {applied && applicationResult && (
                <div className="mb-8 p-8 rounded-3xl bg-gradient-to-r from-emerald-500/10 via-green-500/10 to-teal-500/10 border-2 border-emerald-300/50 dark:border-emerald-700/50 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br from-emerald-500/20 to-teal-500/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>

                    <div className="relative z-10 flex flex-col md:flex-row items-center gap-6">
                        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-2xl shadow-emerald-500/30 shrink-0">
                            <CheckCircle className="w-10 h-10 text-white" />
                        </div>
                        <div className="flex-1 text-center md:text-left">
                            <h2 className="text-2xl font-black uppercase tracking-tight bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent mb-2">
                                Application Submitted! 🎉
                            </h2>
                            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed mb-3">
                                Your application for <strong>{applicationResult.jobTitle}</strong> at <strong>{applicationResult.companyName}</strong> has been received.
                            </p>
                            <div className="flex flex-wrap gap-3">
                                <span className="px-4 py-2 rounded-xl bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-black uppercase tracking-widest">
                                    ID: {applicationResult.applicationId}
                                </span>
                                <span className="px-4 py-2 rounded-xl bg-blue-500/20 text-blue-700 dark:text-blue-300 text-xs font-bold flex items-center gap-2">
                                    <Sparkles className="w-3 h-3" />
                                    AI analyzing your profile...
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Content */}
                <div className="lg:col-span-2 space-y-8">
                    {/* Header Card */}
                    <div className="card shadow-2xl p-10 border-none bg-slate-500/[0.02] relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-600 to-purple-600"></div>

                        <div className="flex items-center gap-4 mb-6">
                            <div className="w-14 h-14 rounded-2xl bg-blue-600/10 flex items-center justify-center text-blue-600">
                                <Building2 className="w-7 h-7" />
                            </div>
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest opacity-40">{job.company?.name}</p>
                                <h1 className="text-3xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>{job.title}</h1>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-3 mb-6">
                            <span className="text-[9px] font-black px-3 py-1.5 rounded-lg bg-blue-600/10 text-blue-600 uppercase tracking-widest">
                                {job.industry}
                            </span>
                            <span className="text-[9px] font-black px-3 py-1.5 rounded-lg bg-purple-600/10 text-purple-600 uppercase tracking-widest">
                                {job.seniority}
                            </span>
                            {job.location && (
                                <span className="text-[9px] font-bold px-3 py-1.5 rounded-lg bg-slate-500/10 flex items-center gap-1.5">
                                    <MapPin className="w-3 h-3" />
                                    {job.location}
                                </span>
                            )}
                        </div>

                        {job.salaryRange && (
                            <p className="text-2xl font-black text-green-600 mb-4">{job.salaryRange}</p>
                        )}

                        <p className="text-[10px] font-bold opacity-40 flex items-center gap-2">
                            <Clock className="w-3 h-3" />
                            Posted {new Date(job.createdAt).toLocaleDateString()}
                        </p>
                    </div>

                    {/* Description */}
                    <div className="card shadow-xl p-8 border-none bg-slate-500/[0.02]">
                        <h2 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-30 mb-6">Job Description</h2>
                        <div className="prose prose-sm max-w-none opacity-80" style={{ color: 'var(--text)' }}>
                            <p className="whitespace-pre-line leading-relaxed">{job.description}</p>
                        </div>
                    </div>

                    {/* Requirements */}
                    {job.requirements && (
                        <div className="card shadow-xl p-8 border-none bg-slate-500/[0.02]">
                            <h2 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-30 mb-6">Requirements</h2>

                            {job.requirements.skills && job.requirements.skills.length > 0 && (
                                <div className="mb-6">
                                    <h3 className="text-[9px] font-black uppercase tracking-widest text-blue-600 mb-3">Skills</h3>
                                    <div className="flex flex-wrap gap-2">
                                        {job.requirements.skills.map((skill, i) => (
                                            <span key={i} className="text-[10px] font-bold px-3 py-1.5 rounded-lg bg-blue-600/5 border border-blue-600/10">
                                                {skill}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {job.requirements.experience && job.requirements.experience.length > 0 && (
                                <div className="mb-6">
                                    <h3 className="text-[9px] font-black uppercase tracking-widest text-purple-600 mb-3">Experience</h3>
                                    <ul className="space-y-2">
                                        {job.requirements.experience.map((exp, i) => (
                                            <li key={i} className="flex items-start gap-2 text-sm opacity-80">
                                                <Check className="w-4 h-4 text-purple-600 mt-0.5 flex-shrink-0" />
                                                {exp}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {job.requirements.education && job.requirements.education.length > 0 && (
                                <div>
                                    <h3 className="text-[9px] font-black uppercase tracking-widest text-green-600 mb-3">Education</h3>
                                    <ul className="space-y-2">
                                        {job.requirements.education.map((edu, i) => (
                                            <li key={i} className="flex items-start gap-2 text-sm opacity-80">
                                                <Check className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                                                {edu}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Sidebar - Apply Button */}
                <div className="space-y-6">
                    <div className="card shadow-2xl p-8 border-none bg-gradient-to-br from-blue-600/5 to-purple-600/5 sticky top-6">
                        {applied ? (
                            <div className="text-center">
                                <div className="w-16 h-16 rounded-full bg-green-600/20 flex items-center justify-center mx-auto mb-6">
                                    <Check className="w-8 h-8 text-green-600" />
                                </div>
                                <h3 className="text-lg font-black uppercase tracking-tight text-green-600 mb-2">Applied!</h3>
                                <p className="text-[10px] font-bold opacity-60 mb-6">Your application is being reviewed by AI.</p>
                                <button
                                    onClick={() => router.push('/portal/applications')}
                                    className="btn btn-secondary w-full"
                                >
                                    View My Applications
                                </button>
                            </div>
                        ) : (
                            <div className="text-center">
                                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center mx-auto mb-6 shadow-xl shadow-blue-600/30">
                                    <Briefcase className="w-8 h-8 text-white" />
                                </div>
                                <h3 className="text-lg font-black uppercase tracking-tight mb-2" style={{ color: 'var(--text)' }}>
                                    Interested?
                                </h3>
                                <p className="text-xs opacity-60 mb-6">Submit your application and let AI match you!</p>

                                <button
                                    onClick={() => setShowApplyModal(true)}
                                    className="w-full p-4 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-black uppercase text-[10px] tracking-widest shadow-xl shadow-blue-600/20 hover:scale-[1.02] transition-transform flex items-center justify-center gap-3"
                                >
                                    <Send className="w-4 h-4" />
                                    Apply Now
                                </button>

                                <p className="text-[9px] font-bold opacity-40 text-center mt-4">
                                    🤖 AI will analyze your profile
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Apply Modal - Premium Design */}
            {showApplyModal && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fadeIn">
                    {/* Close button outside modal - Always visible */}
                    <button
                        onClick={() => setShowApplyModal(false)}
                        className="absolute top-6 right-6 p-3 bg-white/10 hover:bg-white/20 rounded-full backdrop-blur-sm transition-all z-[60] group"
                    >
                        <X className="w-6 h-6 text-white group-hover:rotate-90 transition-transform" />
                    </button>

                    <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-xl w-full max-h-[92vh] flex flex-col overflow-hidden relative animate-scaleIn">
                        {/* 1. Header Section - Fixed at top */}
                        <div className="relative shrink-0 overflow-hidden">
                            {/* Decorative gradient background */}
                            <div className="absolute top-0 left-0 w-full h-[140px] bg-gradient-to-br from-blue-600 via-purple-600 to-pink-500 opacity-100"></div>
                            <div className="absolute top-0 left-0 w-full h-[140px] bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4xIj48cGF0aCBkPSJNMzYgMzRWMGgydjM0aDM2djJIMzh2MjRoLTJ2LTI0SDB2LTJoMzZ6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-20"></div>

                            {/* Modal Header content */}
                            <div className="relative z-10 p-6 pt-8 text-white text-center">
                                <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center mx-auto mb-3 shadow-2xl border border-white/20">
                                    <Sparkles className="w-8 h-8 text-white" />
                                </div>
                                <h2 className="text-xl font-black uppercase tracking-tight">Apply Now</h2>
                                <p className="text-white/80 text-xs font-medium">{job.title} • {job.company?.name}</p>
                            </div>
                        </div>

                        {/* 2. Scrollable Content Section */}
                        <div className="flex-1 overflow-y-auto px-6 py-4 custom-scrollbar">
                            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-6 border border-slate-100 dark:border-slate-700 mt-2">
                                {error && (
                                    <div className="mb-5 p-4 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 rounded-r-xl">
                                        <p className="text-red-600 dark:text-red-400 text-sm font-semibold">{error}</p>
                                    </div>
                                )}

                                <div className="space-y-5">
                                    {/* Name */}
                                    <div className="group">
                                        <label className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-2 mb-2">
                                            <div className="w-6 h-6 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                                                <User className="w-3.5 h-3.5 text-blue-600" />
                                            </div>
                                            Full Name <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            className="w-full p-4 rounded-xl border-2 font-medium bg-slate-50 dark:bg-slate-700 border-slate-200 dark:border-slate-600 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all text-slate-800 dark:text-white"
                                            placeholder="Enter your full name"
                                        />
                                    </div>

                                    {/* Email */}
                                    <div className="group">
                                        <label className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-2 mb-2">
                                            <div className="w-6 h-6 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                                                <Mail className="w-3.5 h-3.5 text-purple-600" />
                                            </div>
                                            Email Address <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="email"
                                            value={formData.email}
                                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                            className="w-full p-4 rounded-xl border-2 font-medium bg-slate-50 dark:bg-slate-700 border-slate-200 dark:border-slate-600 focus:border-purple-500 focus:ring-4 focus:ring-purple-500/10 outline-none transition-all text-slate-800 dark:text-white"
                                            placeholder="your.email@example.com"
                                        />
                                    </div>

                                    {/* Phone */}
                                    <div className="group">
                                        <label className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-2 mb-2">
                                            <div className="w-6 h-6 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                                                <Phone className="w-3.5 h-3.5 text-green-600" />
                                            </div>
                                            Phone Number
                                        </label>
                                        <input
                                            type="tel"
                                            value={formData.phone}
                                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                            className="w-full p-4 rounded-xl border-2 font-medium bg-slate-50 dark:bg-slate-700 border-slate-200 dark:border-slate-600 focus:border-green-500 focus:ring-4 focus:ring-green-500/10 outline-none transition-all text-slate-800 dark:text-white"
                                            placeholder="+92 300 1234567"
                                        />
                                    </div>

                                    {/* CV Upload */}
                                    <div className="group">
                                        <label className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-2 mb-2">
                                            <div className="w-6 h-6 rounded-lg bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                                                <FileText className="w-3.5 h-3.5 text-orange-600" />
                                            </div>
                                            Upload CV / Resume <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            accept=".pdf,.doc,.docx"
                                            onChange={handleFileChange}
                                            className="hidden"
                                        />
                                        <div
                                            onClick={() => fileInputRef.current?.click()}
                                            className={`w-full p-5 rounded-xl border-2 border-dashed cursor-pointer transition-all hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/10 ${cvFile
                                                ? 'border-green-400 bg-green-50 dark:bg-green-900/20'
                                                : 'border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700'
                                                }`}
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${cvFile ? 'bg-green-100 dark:bg-green-800' : 'bg-slate-200 dark:bg-slate-600'
                                                    }`}>
                                                    {cvFile ? (
                                                        <CheckCircle className="w-6 h-6 text-green-600" />
                                                    ) : (
                                                        <Upload className="w-6 h-6 text-slate-400" />
                                                    )}
                                                </div>
                                                <div className="flex-1">
                                                    {cvFile ? (
                                                        <>
                                                            <p className="font-bold text-green-700 dark:text-green-400 text-sm">{cvFile.name}</p>
                                                            <p className="text-xs text-slate-500 mt-1">Click to change file</p>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <p className="font-bold text-slate-700 dark:text-slate-300 text-sm">Click to upload your CV</p>
                                                            <p className="text-xs text-slate-500 mt-1">PDF, DOC, DOCX (Max 10MB)</p>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Cover Letter (Optional) */}
                                    <div className="group">
                                        <label className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-2 mb-2">
                                            <div className="w-6 h-6 rounded-lg bg-pink-100 dark:bg-pink-900/30 flex items-center justify-center">
                                                <FileText className="w-3.5 h-3.5 text-pink-600" />
                                            </div>
                                            Cover Letter <span className="text-slate-400 text-[10px]">(Optional)</span>
                                        </label>
                                        <textarea
                                            value={formData.coverLetter}
                                            onChange={(e) => setFormData({ ...formData, coverLetter: e.target.value })}
                                            className="w-full p-4 rounded-xl border-2 font-medium bg-slate-50 dark:bg-slate-700 border-slate-200 dark:border-slate-600 focus:border-pink-500 focus:ring-4 focus:ring-pink-500/10 outline-none transition-all h-24 resize-none text-slate-800 dark:text-white"
                                            placeholder="Why are you the perfect fit for this role?"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 3. Footer Section - Fixed at bottom */}
                        <div className="shrink-0 p-6 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-700">
                            <button
                                onClick={handleApply}
                                disabled={applying}
                                className="w-full p-4 rounded-xl bg-gradient-to-r from-blue-600 via-purple-600 to-pink-500 text-white font-bold uppercase text-sm tracking-wide shadow-xl shadow-purple-500/20 hover:shadow-purple-500/40 hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50 flex items-center justify-center gap-3"
                            >
                                {applying ? (
                                    <>
                                        <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                                        <span>Submitting Application...</span>
                                    </>
                                ) : (
                                    <>
                                        <Sparkles className="w-5 h-5" />
                                        <span>Submit Application</span>
                                    </>
                                )}
                            </button>
                            <p className="text-center text-[10px] text-slate-500 font-bold mt-3 uppercase tracking-widest flex items-center justify-center gap-2">
                                <span className="bg-blue-100 dark:bg-blue-900/30 p-1 rounded">🤖</span> Instant AI Profile Analysis
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
