'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { publicApi } from '@/lib/api';
import { Briefcase, MapPin, Building2, Users, ArrowRight } from 'lucide-react';

interface PublicJob {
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
    };
    company?: {
        name: string;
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
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
            {/* Header */}
            <header className="bg-slate-800/50 border-b border-slate-700">
                <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                            <span className="text-white font-bold text-sm">S</span>
                        </div>
                        <span className="text-white font-semibold">SAHROS</span>
                    </Link>
                    <Link href="/login" className="btn btn-primary">
                        Login to Apply
                    </Link>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-4xl mx-auto px-4 py-8">
                {/* Job Header */}
                <div className="bg-slate-800/50 rounded-2xl border border-slate-700 p-8 mb-8">
                    {job.company && (
                        <div className="flex items-center gap-2 text-blue-400 mb-4">
                            <Building2 className="w-4 h-4" />
                            <span>{job.company.name}</span>
                        </div>
                    )}
                    <h1 className="text-3xl md:text-4xl font-bold text-white mb-4">{job.title}</h1>
                    <div className="flex flex-wrap gap-3">
                        <span className="flex items-center gap-2 bg-slate-700/50 px-4 py-2 rounded-lg text-slate-300">
                            <Briefcase className="w-4 h-4" />
                            {job.industry}
                        </span>
                        <span className="flex items-center gap-2 bg-slate-700/50 px-4 py-2 rounded-lg text-slate-300">
                            <Users className="w-4 h-4" />
                            {job.seniority}
                        </span>
                        {job.location && (
                            <span className="flex items-center gap-2 bg-slate-700/50 px-4 py-2 rounded-lg text-slate-300">
                                <MapPin className="w-4 h-4" />
                                {job.location}
                            </span>
                        )}
                    </div>
                    {job.salaryRange && (
                        <p className="mt-4 text-green-400 font-semibold">{job.salaryRange}</p>
                    )}
                </div>

                {/* Job Description */}
                <div className="bg-slate-800/50 rounded-2xl border border-slate-700 p-8 mb-8">
                    <h2 className="text-xl font-semibold text-white mb-4">Job Description</h2>
                    <div className="prose prose-invert max-w-none">
                        <pre className="whitespace-pre-wrap text-slate-300 text-sm font-sans leading-relaxed bg-transparent p-0">
                            {job.description}
                        </pre>
                    </div>
                </div>

                {/* Requirements */}
                {job.requirements && (job.requirements.skills?.length || job.requirements.experience?.length) ? (
                    <div className="bg-slate-800/50 rounded-2xl border border-slate-700 p-8 mb-8">
                        {job.requirements.skills && job.requirements.skills.length > 0 && (
                            <div className="mb-6">
                                <h3 className="text-lg font-semibold text-white mb-3">Required Skills</h3>
                                <div className="flex flex-wrap gap-2">
                                    {job.requirements.skills.map((skill, i) => (
                                        <span key={i} className="bg-blue-500/20 text-blue-300 px-3 py-1 rounded-full text-sm">
                                            {skill}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}
                        {job.requirements.experience && job.requirements.experience.length > 0 && (
                            <div>
                                <h3 className="text-lg font-semibold text-white mb-3">Experience Required</h3>
                                <ul className="space-y-2">
                                    {job.requirements.experience.map((exp, i) => (
                                        <li key={i} className="flex items-start gap-2 text-slate-300">
                                            <ArrowRight className="w-4 h-4 mt-1 text-blue-400 flex-shrink-0" />
                                            {exp}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                ) : null}

                {/* CTA */}
                <div className="text-center bg-gradient-to-r from-blue-600/20 to-purple-600/20 rounded-2xl border border-blue-500/30 p-8">
                    <h2 className="text-2xl font-bold text-white mb-2">Interested in this position?</h2>
                    <p className="text-slate-400 mb-6">Login to apply and track your application</p>
                    <div className="flex justify-center gap-4">
                        <Link href="/register" className="btn btn-primary">
                            Create Account
                        </Link>
                        <Link href="/login" className="btn btn-ghost">
                            Login
                        </Link>
                    </div>
                </div>
            </main>

            {/* Footer */}
            <footer className="border-t border-slate-800 py-8 mt-16">
                <div className="max-w-4xl mx-auto px-4 text-center text-slate-500">
                    <p>Powered by SAHROS - Smart AI HR Operating System</p>
                </div>
            </footer>
        </div>
    );
}
