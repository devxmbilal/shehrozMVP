'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { reportsApi, jobsApi } from '@/lib/api';
import { Job } from '@/types';
import { Printer, BarChart2 } from 'lucide-react';

export default function ReportsPage() {
    const [summary, setSummary] = useState<any>(null);
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [summaryRes, jobsRes] = await Promise.all([
                    reportsApi.summary(),
                    jobsApi.list(),
                ]);
                setSummary(summaryRes.data.summary);
                setJobs(jobsRes.data.jobs);
            } catch (error) {
                console.error('Failed to fetch reports:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const handlePrint = () => {
        window.print();
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
        );
    }

    return (
        <div className="animate-fadeIn">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                        <BarChart2 className="w-8 h-8 text-blue-500" />
                        Reports
                    </h1>
                    <p className="text-slate-400 mt-1">Recruitment analytics and insights</p>
                </div>
                <button
                    onClick={handlePrint}
                    className="btn btn-ghost flex items-center gap-2 no-print"
                >
                    <Printer className="w-4 h-4" />
                    Print Report
                </button>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                <div className="card text-center">
                    <p className="text-4xl font-bold text-blue-400">{summary?.jobs.total || 0}</p>
                    <p className="text-slate-400 mt-2">Total Jobs</p>
                </div>
                <div className="card text-center">
                    <p className="text-4xl font-bold text-green-400">{summary?.jobs.active || 0}</p>
                    <p className="text-slate-400 mt-2">Active Jobs</p>
                </div>
                <div className="card text-center">
                    <p className="text-4xl font-bold text-purple-400">{summary?.candidates.total || 0}</p>
                    <p className="text-slate-400 mt-2">Total Candidates</p>
                </div>
                <div className="card text-center">
                    <p className="text-4xl font-bold text-yellow-400">{summary?.interviews.completed || 0}</p>
                    <p className="text-slate-400 mt-2">Completed Interviews</p>
                </div>
            </div>

            {/* Detailed Reports by Job */}
            <div className="card">
                <h2 className="text-xl font-semibold mb-4">Job Reports</h2>
                {jobs.length === 0 ? (
                    <p className="text-slate-400">No jobs to report on</p>
                ) : (
                    <div className="space-y-3">
                        {jobs.map((job) => (
                            <Link
                                key={job._id}
                                href={`/reports/${job._id}`}
                                className="block p-4 bg-slate-700/30 rounded-lg hover:bg-slate-700/50 transition-all"
                            >
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="font-medium text-white">{job.title}</p>
                                        <p className="text-sm text-slate-400">{job.industry} • {job.seniority}</p>
                                    </div>
                                    <span className="text-blue-400">View Report →</span>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
