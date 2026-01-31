'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { publicApi } from '@/lib/api';
import { Briefcase, MapPin, Building2, Users, ArrowRight, Mail } from 'lucide-react';

interface PublicJob {
    _id: string;
    title: string;
    description: string;
    industry: string;
    seniority: string;
    location?: string;
    salaryRange?: string;
    coverImage?: string;
    notificationEmail?: string;
    requirements?: {
        skills?: string[];
        experience?: string[];
    };
    company?: {
        name: string;
        email?: string;
    };
}

export default function PublicJobViewPage() {
    const params = useParams();
    const [job, setJob] = useState<PublicJob | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchJob = async () => {
            try {
                const res = await publicApi.getJob(params.id as string);
                setJob(res.data.job);
            } catch (err: any) {
                setError(err.response?.data?.error || 'Job not found');
            } finally {
                setLoading(false);
            }
        };
        fetchJob();
    }, [params.id]);

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
        );
    }

    if (error || !job) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
                <div className="text-center">
                    <Briefcase className="w-16 h-16 mx-auto mb-4 text-slate-600" />
                    <h1 className="text-2xl font-bold text-white mb-2">Job Not Available</h1>
                    <p className="text-slate-400 mb-6">{error || 'This job posting is no longer available.'}</p>
                    <Link href="/" className="btn btn-primary">
                        Go to Homepage
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen animate-fadeIn transition-colors duration-300" style={{ background: 'var(--background)' }}>
            {/* Header */}
            <header className="border-b transition-all duration-300" style={{ background: 'var(--surface)', borderColor: 'var(--surface-border)' }}>
                <div className="max-w-5xl mx-auto px-6 py-5 flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-3 group">
                        <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-600/20 group-hover:scale-105 transition-transform">
                            <span className="text-white font-black text-lg">S</span>
                        </div>
                        <span className="text-xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>SAHROS <span className="text-blue-600">_OPS</span></span>
                    </Link>
                    <Link href="/login" className="p-3 px-8 rounded-xl bg-blue-600 text-white shadow-2xl shadow-blue-600/30 font-black uppercase text-[10px] tracking-widest hover:scale-105 transition-transform">
                        ACCESS TERMINAL
                    </Link>
                </div>
            </header>

            {/* Cover Image Banner */}
            {job.coverImage && (
                <div className="w-full h-64 relative overflow-hidden">
                    <img
                        src={job.coverImage}
                        alt={job.title}
                        className="w-full h-full object-cover"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent"></div>
                </div>
            )}

            {/* Main Content */}
            <main className="max-w-5xl mx-auto px-6 py-12">
                {/* Job Header */}
                <div className="card shadow-2xl p-10 mb-10 border-none relative overflow-hidden bg-slate-500/[0.02]">
                    <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-600"></div>
                    {job.company && (
                        <div className="flex items-center gap-2 text-blue-600 mb-6 font-black uppercase text-[10px] tracking-[0.2em]">
                            <Building2 className="w-4 h-4" />
                            <span>{job.company.name} // ORIGIN</span>
                        </div>
                    )}
                    <h1 className="text-5xl md:text-6xl font-black uppercase tracking-tighter leading-tight mb-8" style={{ color: 'var(--text)' }}>{job.title}</h1>
                    <div className="flex flex-wrap gap-4">
                        <span className="flex items-center gap-3 bg-slate-500/5 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest opacity-60">
                            <Briefcase className="w-4 h-4 text-blue-600" />
                            {job.industry}
                        </span>
                        <span className="flex items-center gap-3 bg-slate-500/5 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest opacity-60">
                            <Users className="w-4 h-4 text-indigo-600" />
                            {job.seniority}
                        </span>
                        {job.location && (
                            <span className="flex items-center gap-3 bg-slate-500/5 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest opacity-60">
                                <MapPin className="w-4 h-4 text-red-600" />
                                {job.location}
                            </span>
                        )}
                    </div>
                    {job.salaryRange && (
                        <p className="mt-8 text-green-600 font-black text-sm tracking-widest uppercase bg-green-600/5 inline-block px-4 py-2 rounded-lg">{job.salaryRange} [ESTIMATE]</p>
                    )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                    <div className="lg:col-span-2 space-y-10">
                        {/* Job Description */}
                        <div className="card shadow-2xl p-10 bg-slate-500/[0.02] border-none">
                            <h2 className="text-[10px] font-black uppercase mb-10 tracking-[0.3em] opacity-30 flex items-center gap-4">
                                MISSION PARAMETERS
                                <div className="h-px flex-1 bg-slate-500/5"></div>
                            </h2>
                            <div className="prose prose-blue max-w-none">
                                <pre className="whitespace-pre-wrap text-base font-medium leading-relaxed font-sans italic opacity-80" style={{ color: 'var(--text)' }}>
                                    {job.description}
                                </pre>
                            </div>
                        </div>

                        {/* Requirements */}
                        {job.requirements && (job.requirements.skills?.length || job.requirements.experience?.length) ? (
                            <div className="card shadow-2xl p-10 bg-slate-500/[0.02] border-none">
                                <h2 className="text-[10px] font-black uppercase mb-10 tracking-[0.3em] opacity-30 flex items-center gap-4">
                                    ASSET REQUIREMENTS
                                    <div className="h-px flex-1 bg-slate-500/5"></div>
                                </h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                                    {job.requirements.skills && job.requirements.skills.length > 0 && (
                                        <div>
                                            <h3 className="text-[9px] font-black text-blue-600 uppercase tracking-widest mb-6">ESSENTIAL CAPABILITIES</h3>
                                            <div className="flex flex-wrap gap-2">
                                                {job.requirements.skills.map((skill, i) => (
                                                    <span key={i} className="bg-blue-600/5 text-blue-600 px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest border border-blue-600/10">
                                                        {skill}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    {job.requirements.experience && job.requirements.experience.length > 0 && (
                                        <div>
                                            <h3 className="text-[9px] font-black text-indigo-600 uppercase tracking-widest mb-6">QUALIFICATION VECTORS</h3>
                                            <ul className="space-y-4">
                                                {job.requirements.experience.map((exp, i) => (
                                                    <li key={i} className="flex items-start gap-3 text-xs font-bold italic opacity-70" style={{ color: 'var(--text)' }}>
                                                        <ArrowRight className="w-4 h-4 mt-0.5 text-blue-600 flex-shrink-0" />
                                                        {exp}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : null}
                    </div>

                    <div className="space-y-10">
                        {/* CTA */}
                        <div className="card shadow-2xl p-10 bg-blue-600/[0.03] border-none relative overflow-hidden group">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/5 rounded-bl-full -mr-10 -mt-10 group-hover:scale-110 transition-transform"></div>
                            <h2 className="text-2xl font-black uppercase tracking-tight mb-4" style={{ color: 'var(--text)' }}>Ready for deployment?</h2>
                            <p className="opacity-40 text-xs font-bold uppercase tracking-widest mb-10 italic leading-relaxed">Initialize your application sequence via the SAHROS terminal interface.</p>
                            <div className="space-y-4">
                                {/* Apply via Email - Primary CTA */}
                                {(job.notificationEmail || job.company?.email) && (
                                    <a
                                        href={`mailto:${job.notificationEmail || job.company?.email}?subject=${encodeURIComponent(`[JOB-${job._id}] Application for ${job.title}`)}&body=${encodeURIComponent(`Dear Hiring Team,\n\nI am interested in applying for the ${job.title} position at ${job.company?.name || 'your company'}.\n\nPlease find my CV attached.\n\nBest regards`)}`}
                                        className="p-4 rounded-2xl bg-green-600 text-white shadow-2xl shadow-green-600/30 font-black uppercase text-[10px] tracking-[0.3em] hover:scale-[1.02] transition-transform w-full inline-flex items-center justify-center gap-3"
                                    >
                                        <Mail className="w-4 h-4" />
                                        APPLY VIA EMAIL
                                    </a>
                                )}
                                <Link href="/register" className="p-4 rounded-2xl bg-blue-600 text-white shadow-2xl shadow-blue-600/30 font-black uppercase text-[10px] tracking-[0.3em] hover:scale-[1.02] transition-transform w-full inline-block text-center">
                                    INITIALIZE IDENTITY
                                </Link>
                                <Link href="/login" className="p-4 rounded-2xl bg-slate-500/5 border border-slate-500/10 font-black uppercase text-[10px] tracking-[0.3em] hover:bg-slate-500/10 transition-all w-full inline-block text-center" style={{ color: 'var(--text)' }}>
                                    LOGIN
                                </Link>
                            </div>
                        </div>

                        {/* Company Stats maybe? */}
                        <div className="card shadow-2xl p-8 bg-slate-500/[0.02] border-none">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-8 h-8 rounded-lg bg-blue-600/10 flex items-center justify-center text-blue-600">
                                    <Building2 className="w-4 h-4" />
                                </div>
                                <span className="text-[10px] font-black uppercase tracking-widest opacity-30">Security Clearance</span>
                            </div>
                            <p className="text-[10px] font-black uppercase tracking-widest opacity-40 leading-relaxed italic">Verified role by SAHROS recruitment protocols. All communications encrypted and tracked.</p>
                        </div>
                    </div>
                </div>
            </main>

            {/* Footer */}
            <footer className="border-t py-12 mt-20 transition-all duration-300" style={{ borderColor: 'var(--surface-border)', background: 'var(--surface)' }}>
                <div className="max-w-5xl mx-auto px-6 text-center">
                    <p className="text-[10px] font-black uppercase tracking-[0.4em] opacity-20">POWERED BY SAHROS // SMART AI HR OPERATING SYSTEM</p>
                </div>
            </footer>
        </div>
    );
}
