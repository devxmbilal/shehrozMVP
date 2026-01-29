'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Building2, MapPin, Clock, Briefcase, Check, Send } from 'lucide-react';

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
    aiGeneratedQuestions?: string[];
    createdAt: string;
    company: {
        _id: string;
        name: string;
        logo?: string;
        primaryColor?: string;
    };
}

export default function JobDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const [job, setJob] = useState<Job | null>(null);
    const [loading, setLoading] = useState(true);
    const [applying, setApplying] = useState(false);
    const [applied, setApplied] = useState(false);
    const [error, setError] = useState('');
    const [coverLetter, setCoverLetter] = useState('');

    useEffect(() => {
        const fetchJob = async () => {
            try {
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/candidate/jobs/${params.id}`);
                const data = await res.json();
                setJob(data.job);
            } catch (error) {
                console.error('Failed to fetch job:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchJob();
    }, [params.id]);

    const handleApply = async () => {
        setApplying(true);
        setError('');

        try {
            const token = localStorage.getItem('candidateToken');
            if (!token) {
                router.push('/portal');
                return;
            }

            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/candidate/jobs/${params.id}/apply`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ coverLetter }),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to apply');
            }

            setApplied(true);
        } catch (err: any) {
            setError(err.message);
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

                {/* Sidebar - Apply */}
                <div className="space-y-6">
                    <div className="card shadow-2xl p-8 border-none bg-blue-600/[0.03] sticky top-6">
                        {applied ? (
                            <div className="text-center">
                                <div className="w-16 h-16 rounded-full bg-green-600/20 flex items-center justify-center mx-auto mb-6">
                                    <Check className="w-8 h-8 text-green-600" />
                                </div>
                                <h3 className="text-lg font-black uppercase tracking-tight text-green-600 mb-2">Applied!</h3>
                                <p className="text-[10px] font-bold opacity-60 mb-6">Your application has been submitted successfully.</p>
                                <button
                                    onClick={() => router.push('/portal/applications')}
                                    className="btn btn-secondary w-full"
                                >
                                    View Applications
                                </button>
                            </div>
                        ) : (
                            <>
                                <h3 className="text-lg font-black uppercase tracking-tight mb-6" style={{ color: 'var(--text)' }}>Apply Now</h3>

                                {error && (
                                    <div className="mb-6 p-4 bg-red-600/10 border border-red-600/30 rounded-xl">
                                        <p className="text-red-600 text-xs font-bold">{error}</p>
                                    </div>
                                )}

                                <div className="mb-6">
                                    <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Cover Letter (Optional)</label>
                                    <textarea
                                        value={coverLetter}
                                        onChange={(e) => setCoverLetter(e.target.value)}
                                        className="input h-32 resize-none"
                                        placeholder="Tell us why you're a great fit..."
                                    />
                                </div>

                                <button
                                    onClick={handleApply}
                                    disabled={applying}
                                    className="w-full p-4 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-black uppercase text-[10px] tracking-widest shadow-xl shadow-blue-600/20 hover:scale-[1.02] transition-transform disabled:opacity-50 flex items-center justify-center gap-3"
                                >
                                    {applying ? 'Submitting...' : (
                                        <>
                                            <Send className="w-4 h-4" />
                                            Submit Application
                                        </>
                                    )}
                                </button>

                                <p className="text-[9px] font-bold opacity-40 text-center mt-4">
                                    Your profile and resume will be shared with the employer
                                </p>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
