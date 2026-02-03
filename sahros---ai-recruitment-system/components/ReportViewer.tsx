import React from 'react';
import type { ReportData, JobRecord, Candidate } from '../types';
import { PrintIcon } from './icons/PrintIcon';
import { SahrosLogoIcon } from './icons/SahrosLogoIcon';
import { CandidatePipelineChart } from './CandidatePipelineChart';
import { calculateOverallScore } from '../utils/scoring';

interface ReportViewerProps {
  reportData: ReportData;
  onBack: () => void;
}

const ReportHeader: React.FC<{ title: string; subtitle: string; generatedAt: Date }> = ({ title, subtitle, generatedAt }) => (
    <div className="mb-8 p-4 bg-slate-100 dark:bg-slate-800 rounded-lg">
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
                <SahrosLogoIcon className="w-8 h-8 text-blue-500 print-text-black" />
                <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 print-text-black">
                    SAHROS Recruitment Report
                </h1>
            </div>
            <div className="text-right text-sm text-slate-500 dark:text-slate-400 print-text-black">
                <p>Generated on:</p>
                <p>{generatedAt.toLocaleString()}</p>
            </div>
        </div>
        <div className="mt-4 pt-4 border-t border-slate-300 dark:border-slate-600">
            <h2 className="text-3xl font-bold text-blue-600 dark:text-blue-400 print-text-black">{title}</h2>
            <p className="text-slate-600 dark:text-slate-300 print-text-black">{subtitle}</p>
        </div>
    </div>
);

const getStatusBadgeClass = (status: Candidate['hiringStatus']) => {
    switch (status) {
        case 'selected': return 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300';
        case 'shortlisted': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300';
        case 'not selected': return 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300';
        default: return 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300';
    }
}

const SummaryReport: React.FC<{ data: JobRecord[] }> = ({ data }) => {
    const totalJobs = data.length;
    const totalCandidates = data.reduce((sum, job) => sum + job.candidates.length, 0);
    const countCandidatesByStage = (stage: Candidate['stage']) => {
        return data.reduce((acc, job) => acc + job.candidates.filter(c => c.stage === stage).length, 0);
    };

    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg text-center">
                    <p className="text-sm text-slate-500 dark:text-slate-400">Total Jobs</p>
                    <p className="text-3xl font-bold text-slate-800 dark:text-slate-100">{totalJobs}</p>
                </div>
                 <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg text-center">
                    <p className="text-sm text-slate-500 dark:text-slate-400">Total Candidates</p>
                    <p className="text-3xl font-bold text-slate-800 dark:text-slate-100">{totalCandidates}</p>
                </div>
                 <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg text-center">
                    <p className="text-sm text-slate-500 dark:text-slate-400">Avg. Candidates per Job</p>
                    <p className="text-3xl font-bold text-slate-800 dark:text-slate-100">{totalJobs > 0 ? (totalCandidates / totalJobs).toFixed(1) : 0}</p>
                </div>
            </div>

            <div>
                <h3 className="text-xl font-bold mb-4 text-slate-700 dark:text-slate-200">Overall Candidate Pipeline</h3>
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                    <CandidatePipelineChart stats={{
                        screening: countCandidatesByStage('screening'),
                        automatedInterview: countCandidatesByStage('automated_interview'),
                        manualInterview: countCandidatesByStage('manual_interview')
                    }} />
                </div>
            </div>

            <div>
                 <h3 className="text-xl font-bold mb-4 text-slate-700 dark:text-slate-200">Jobs Overview</h3>
                 <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-slate-100 dark:bg-slate-800">
                            <tr>
                                <th className="p-3 font-semibold">Job Title</th>
                                <th className="p-3 font-semibold">Date Created</th>
                                <th className="p-3 font-semibold text-center">Total Candidates</th>
                                <th className="p-3 font-semibold text-center">Shortlisted</th>
                                <th className="p-3 font-semibold text-center">Selected</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.map(job => (
                                <tr key={job.id} className="border-b border-slate-200 dark:border-slate-700">
                                    <td className="p-3">{job.roleTitle}</td>
                                    <td className="p-3">{job.createdAt.toLocaleDateString()}</td>
                                    <td className="p-3 text-center">{job.candidates.length}</td>
                                    <td className="p-3 text-center">{job.candidates.filter(c => c.hiringStatus === 'shortlisted').length}</td>
                                    <td className="p-3 text-center">{job.candidates.filter(c => c.hiringStatus === 'selected').length}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

const DetailedReport: React.FC<{ job: JobRecord }> = ({ job }) => {
    return (
        <div className="space-y-8">
            <div>
                <h3 className="text-xl font-bold mb-2 text-slate-700 dark:text-slate-200">Job Description Snippet</h3>
                <p className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg text-sm text-slate-600 dark:text-slate-400 max-h-40 overflow-y-auto font-serif">
                    {job.jobDescription.substring(0, 1000)}...
                </p>
            </div>
            <div>
                 <h3 className="text-xl font-bold mb-4 text-slate-700 dark:text-slate-200">Candidate Details</h3>
                 {job.candidates.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-slate-100 dark:bg-slate-800">
                                <tr>
                                    <th className="p-3 font-semibold">Candidate</th>
                                    <th className="p-3 font-semibold text-center">CV Score</th>
                                    <th className="p-3 font-semibold text-center">AI Interview Score</th>
                                    <th className="p-3 font-semibold text-center">Manual Interview Score</th>
                                    <th className="p-3 font-semibold">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {job.candidates.map(candidate => (
                                    <tr key={candidate.id} className="border-b border-slate-200 dark:border-slate-700">
                                        <td className="p-3 font-medium">{candidate.name || candidate.fileName}</td>
                                        <td className="p-3 text-center">{candidate.result?.score ?? 'N/A'}%</td>
                                        <td className="p-3 text-center">{candidate.automatedInterviewResult?.overallScore ?? 'N/A'}%</td>
                                        <td className="p-3 text-center">{calculateOverallScore(candidate) > 0 ? `${calculateOverallScore(candidate)}%` : 'N/A'}</td>
                                        <td className="p-3">
                                            <span className={`px-2 py-1 text-xs font-semibold rounded-full capitalize ${getStatusBadgeClass(candidate.hiringStatus)}`}>
                                                {candidate.hiringStatus || 'In Progress'}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                 ) : (
                    <p className="text-center p-8 bg-slate-50 dark:bg-slate-800/50 rounded-lg text-slate-500 dark:text-slate-400">No candidates have been evaluated for this job.</p>
                 )}
            </div>
        </div>
    );
};

export const ReportViewer: React.FC<ReportViewerProps> = ({ reportData, onBack }) => {

    const handlePrint = () => {
        window.print();
    };

    const isSummary = reportData.type === 'summary';
    const title = isSummary ? "Overall Recruitment Summary" : `Detailed Report: ${reportData.job.jobId ? `${reportData.job.jobId} - ` : ''}${reportData.job.roleTitle}`;
    const subtitle = isSummary ? "An overview of all jobs and candidate pipelines." : `Generated for job created on ${reportData.job.createdAt.toLocaleDateString()}.`;

    return (
        <div className="animate-fade-in">
            <div className="bg-white dark:bg-slate-900 shadow-xl rounded-2xl p-6 md:p-8 print-container">
                <div className="no-print mb-6 flex justify-between items-center">
                    <button onClick={onBack} className="font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 transition-colors">
                        &larr; Back to Dashboard
                    </button>
                    <button 
                        onClick={handlePrint}
                        className="flex items-center gap-2 bg-blue-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
                    >
                        <PrintIcon className="w-5 h-5" />
                        Print Report
                    </button>
                </div>
                
                <div className="print-bg-white print-text-black">
                  <ReportHeader title={title} subtitle={subtitle} generatedAt={reportData.generatedAt} />
                  
                  {isSummary ? (
                    <SummaryReport data={reportData.allJobs} />
                  ) : (
                    <DetailedReport job={reportData.job} />
                  )}
                </div>
            </div>
        </div>
    );
};
