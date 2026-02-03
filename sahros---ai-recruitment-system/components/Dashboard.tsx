
import React, { useMemo } from 'react';
import type { JobRecord, ReportData } from '../types';
import { BotIcon } from './icons/BotIcon';
import { SparklesIcon } from './icons/SparklesIcon';
import { ClipboardListIcon } from './icons/ClipboardListIcon';
import { SahrosLogoIcon } from './icons/SahrosLogoIcon';

const JobOverviewCard: React.FC<{ job: JobRecord; onSelect: (id: string) => void }> = ({ job, onSelect }) => {
    const completed = job.candidates.filter(c => c.status === 'completed').length;
    const evaluating = job.candidates.filter(c => c.status === 'evaluating').length;

    return (
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-md border border-slate-200 dark:border-slate-700 hover:shadow-lg transition-shadow">
            <div className="flex justify-between items-start mb-4">
                <div>
                    <h4 className="font-bold text-lg text-slate-800 dark:text-slate-100 mb-1">{job.roleTitle}</h4>
                    <p className="text-xs text-slate-500">{job.industry} • {job.region}</p>
                </div>
                {evaluating > 0 ? (
                    <span className="px-2 py-1 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-full text-[10px] font-bold uppercase tracking-wider animate-pulse">
                        Evaluating
                    </span>
                ) : (
                    <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full text-[10px] font-bold uppercase tracking-wider">
                        Active
                    </span>
                )}
            </div>
            
            <div className="space-y-3">
                <div className="flex justify-between text-xs">
                    <span className="text-slate-500">Talent Pool</span>
                    <span className="font-bold text-slate-700 dark:text-slate-300">{completed} Candidates</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5">
                    <div className="bg-blue-500 h-1.5 rounded-full transition-all duration-1000" style={{ width: `${Math.min(100, (completed / 10) * 100)}%` }}></div>
                </div>
            </div>

            <button 
                onClick={() => onSelect(job.id)}
                className="w-full mt-4 py-2 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white rounded-xl text-sm font-semibold transition-all"
            >
                View Details
            </button>
        </div>
    );
};

interface DashboardProps {
  jobs: JobRecord[];
  activeJob: JobRecord | null;
  onGenerateReport: (data: ReportData) => void;
  onJobSelect: (jobId: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ jobs, onJobSelect }) => {
  const stats = useMemo(() => {
    const totalCandidates = jobs.reduce((acc, job) => acc + job.candidates.length, 0);
    const topPerformers = jobs.reduce((acc, job) => acc + job.candidates.filter(c => c.result && c.result.score > 85).length, 0);
    return { totalCandidates, topPerformers };
  }, [jobs]);

  return (
    <div className="space-y-8 animate-fade-in">
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
                <h1 className="text-3xl font-bold text-slate-800 dark:text-white">Dashboard</h1>
                <p className="text-slate-500 dark:text-slate-400 mt-1">Overview of your recruitment activities</p>
            </div>
            <div className="flex gap-3">
                <div className="px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-sm text-center">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Candidates</p>
                    <p className="text-xl font-bold text-blue-600">{stats.totalCandidates}</p>
                </div>
                <div className="px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-sm text-center">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Top Performers</p>
                    <p className="text-xl font-bold text-green-500">{stats.topPerformers}</p>
                </div>
            </div>
        </header>

        <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
                <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">Active Jobs</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {jobs.length > 0 ? (
                        jobs.map(job => <JobOverviewCard key={job.id} job={job} onSelect={onJobSelect} />)
                    ) : (
                        <div className="col-span-2 py-20 bg-white dark:bg-slate-900 rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center">
                            <BotIcon className="w-12 h-12 text-slate-300 mb-4" />
                            <h4 className="text-lg font-bold text-slate-400">No active jobs</h4>
                            <p className="text-sm text-slate-500 mt-1">Create a new job to start your recruitment process.</p>
                        </div>
                    )}
                </div>
            </div>

            <aside className="space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                        <SparklesIcon className="w-5 h-5 text-blue-500" />
                        <h3 className="font-bold text-slate-800 dark:text-slate-100">Recruitment Summary</h3>
                    </div>
                    <div className="space-y-4 text-sm text-slate-600 dark:text-slate-400">
                        {jobs.length > 0 ? (
                            <>
                                <p>You have <strong>{jobs.length}</strong> active roles open. Most activity is currently focused on <strong>{jobs[0].roleTitle}</strong>.</p>
                                <p>Consider moving top-scoring candidates to the AI Interview stage for further evaluation.</p>
                            </>
                        ) : (
                            <p>Get started by defining a new role in the Recruitment section. The AI will then help you screen candidates based on that description.</p>
                        )}
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-sm">
                    <h3 className="font-bold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
                        <ClipboardListIcon className="w-5 h-5 text-slate-400" />
                        Recent Activity
                    </h3>
                    <div className="space-y-4">
                        {[
                            { time: 'Today', task: 'Screened 5 candidates' },
                            { time: 'Yesterday', task: 'Generated JD for Lead Dev' },
                            { time: '2 days ago', task: 'Setup SAHROS account' }
                        ].map((log, i) => (
                            <div key={i} className="flex gap-3 text-xs">
                                <span className="text-slate-400 font-medium whitespace-nowrap">{log.time}</span>
                                <span className="text-slate-600 dark:text-slate-400">{log.task}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </aside>
        </section>
    </div>
  );
};
