'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, Briefcase, MapPin, Users, Building2, Clock } from 'lucide-react';

interface Job {
    _id: string;
    title: string;
    description: string;
    industry: string;
    seniority: string;
    location?: string;
    salaryRange?: string;
    createdAt: string;
    company: {
        _id: string;
        name: string;
        logo?: string;
    };
}

export default function BrowseJobsPage() {
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [industry, setIndustry] = useState('');
    const [seniority, setSeniority] = useState('');
    const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, pages: 0 });

    const fetchJobs = async () => {
        try {
            const params = new URLSearchParams({
                page: pagination.page.toString(),
                limit: pagination.limit.toString(),
            });
            if (search) params.set('search', search);
            if (industry) params.set('industry', industry);
            if (seniority) params.set('seniority', seniority);

            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/candidate/jobs?${params}`);
            const data = await res.json();
            setJobs(data.jobs || []);
            setPagination(data.pagination || { page: 1, limit: 12, total: 0, pages: 0 });
        } catch (error) {
            console.error('Failed to fetch jobs:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchJobs();
    }, [pagination.page, industry, seniority]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setPagination({ ...pagination, page: 1 });
        fetchJobs();
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="animate-fadeIn max-w-6xl mx-auto">
            {/* Header */}
            <div className="mb-12">
                <h1 className="text-5xl font-black uppercase tracking-tighter" style={{ color: 'var(--text)' }}>
                    Browse <span className="text-blue-600">Jobs</span>
                </h1>
                <p className="opacity-40 mt-2 font-black uppercase text-[10px] tracking-[0.3em]">Find your next opportunity</p>
            </div>

            {/* Search & Filters */}
            <div className="card shadow-xl p-6 mb-10 border-none bg-slate-500/[0.02]">
                <form onSubmit={handleSearch} className="flex flex-wrap gap-4">
                    <div className="flex-1 min-w-[250px]">
                        <div className="relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 opacity-40" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search by job title or keywords..."
                                className="input pl-12"
                            />
                        </div>
                    </div>
                    <select
                        value={industry}
                        onChange={(e) => setIndustry(e.target.value)}
                        className="input w-40 cursor-pointer"
                    >
                        <option value="">All Industries</option>
                        <option value="Technology">Technology</option>
                        <option value="Finance">Finance</option>
                        <option value="Healthcare">Healthcare</option>
                        <option value="Retail">Retail</option>
                        <option value="Manufacturing">Manufacturing</option>
                        <option value="Other">Other</option>
                    </select>
                    <select
                        value={seniority}
                        onChange={(e) => setSeniority(e.target.value)}
                        className="input w-40 cursor-pointer"
                    >
                        <option value="">All Levels</option>
                        <option value="Entry Level">Entry Level</option>
                        <option value="Mid Level">Mid Level</option>
                        <option value="Senior">Senior</option>
                        <option value="Lead">Lead</option>
                        <option value="Manager">Manager</option>
                        <option value="Director">Director</option>
                    </select>
                    <button type="submit" className="btn btn-primary px-8">
                        Search
                    </button>
                </form>
            </div>

            {/* Results count */}
            <p className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-6">
                {pagination.total} positions found
            </p>

            {/* Jobs Grid */}
            {jobs.length === 0 ? (
                <div className="card shadow-xl p-16 text-center border-none bg-slate-500/[0.02]">
                    <Briefcase className="w-16 h-16 mx-auto mb-6 opacity-20" />
                    <p className="opacity-30 font-black uppercase text-[10px] tracking-widest italic">No jobs matching your criteria</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {jobs.map((job) => (
                        <Link
                            key={job._id}
                            href={`/portal/jobs/${job._id}`}
                            className="card shadow-xl p-6 border-none bg-slate-500/[0.02] hover:border-blue-600/20 hover:shadow-2xl hover:scale-[1.02] transition-all group relative overflow-hidden"
                        >
                            <div className="absolute top-0 right-0 w-1 h-full bg-blue-600 opacity-0 group-hover:opacity-100 transition-opacity"></div>

                            {/* Company */}
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-600">
                                    <Building2 className="w-5 h-5" />
                                </div>
                                <span className="text-[10px] font-black uppercase tracking-widest opacity-60">{job.company?.name}</span>
                            </div>

                            {/* Title */}
                            <h3 className="text-lg font-black uppercase tracking-tight mb-4 group-hover:text-blue-600 transition-colors" style={{ color: 'var(--text)' }}>
                                {job.title}
                            </h3>

                            {/* Tags */}
                            <div className="flex flex-wrap gap-2 mb-4">
                                <span className="text-[8px] font-black px-2 py-1 rounded bg-blue-600/10 text-blue-600 uppercase tracking-widest">
                                    {job.industry}
                                </span>
                                <span className="text-[8px] font-black px-2 py-1 rounded bg-purple-600/10 text-purple-600 uppercase tracking-widest">
                                    {job.seniority}
                                </span>
                            </div>

                            {/* Details */}
                            <div className="space-y-2 text-[10px] font-bold opacity-50">
                                {job.location && (
                                    <div className="flex items-center gap-2">
                                        <MapPin className="w-3 h-3" />
                                        {job.location}
                                    </div>
                                )}
                                <div className="flex items-center gap-2">
                                    <Clock className="w-3 h-3" />
                                    Posted {new Date(job.createdAt).toLocaleDateString()}
                                </div>
                            </div>

                            {job.salaryRange && (
                                <p className="mt-4 text-green-600 font-black text-sm">{job.salaryRange}</p>
                            )}
                        </Link>
                    ))}
                </div>
            )}

            {/* Pagination */}
            {pagination.pages > 1 && (
                <div className="flex justify-center gap-2 mt-10">
                    {Array.from({ length: pagination.pages }, (_, i) => (
                        <button
                            key={i}
                            onClick={() => setPagination({ ...pagination, page: i + 1 })}
                            className={`w-10 h-10 rounded-lg font-black transition-all ${pagination.page === i + 1
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-500/10 hover:bg-slate-500/20'
                                }`}
                        >
                            {i + 1}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
