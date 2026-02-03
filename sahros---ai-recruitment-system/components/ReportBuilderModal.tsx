
import React, { useState } from 'react';
import type { JobRecord, ReportData } from '../types';
import { XIcon } from './icons/XIcon';

interface ReportBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  jobs: JobRecord[];
  onGenerate: (data: ReportData) => void;
}

export const ReportBuilderModal: React.FC<ReportBuilderModalProps> = ({ isOpen, onClose, jobs, onGenerate }) => {
  const [reportType, setReportType] = useState<'summary' | 'detailed'>('summary');
  const [selectedJobId, setSelectedJobId] = useState<string>(jobs.length > 0 ? jobs[0].id : '');

  if (!isOpen) {
    return null;
  }

  const handleGenerateClick = () => {
    let data: ReportData | null = null;
    if (reportType === 'summary') {
      data = {
        type: 'summary',
        generatedAt: new Date(),
        allJobs: jobs,
      };
    } else if (reportType === 'detailed' && selectedJobId) {
      const selectedJob = jobs.find(job => job.id === selectedJobId);
      if (selectedJob) {
        data = {
          type: 'detailed',
          generatedAt: new Date(),
          job: selectedJob,
        };
      }
    }

    if (data) {
      onGenerate(data);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-builder-title"
    >
      <div
        className="relative bg-white dark:bg-slate-800 w-full max-w-lg m-4 p-6 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700"
        onClick={e => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
          aria-label="Close modal"
        >
          <XIcon className="w-6 h-6" />
        </button>

        <h2 id="report-builder-title" className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-6">
          Build Recruitment Report
        </h2>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">
              Report Type
            </label>
            <div className="flex gap-2">
              <button
                onClick={() => setReportType('summary')}
                className={`w-full text-center p-3 rounded-lg border-2 font-semibold transition-colors ${
                  reportType === 'summary'
                    ? 'bg-blue-50 border-blue-500 text-blue-700 dark:bg-blue-900/50 dark:border-blue-400 dark:text-blue-300'
                    : 'bg-slate-100 border-slate-200 text-slate-600 hover:border-slate-400 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-500'
                }`}
              >
                Summary Report
              </button>
              <button
                onClick={() => setReportType('detailed')}
                className={`w-full text-center p-3 rounded-lg border-2 font-semibold transition-colors ${
                  reportType === 'detailed'
                    ? 'bg-blue-50 border-blue-500 text-blue-700 dark:bg-blue-900/50 dark:border-blue-400 dark:text-blue-300'
                    : 'bg-slate-100 border-slate-200 text-slate-600 hover:border-slate-400 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-500'
                }`}
              >
                Detailed Job Report
              </button>
            </div>
          </div>

          {reportType === 'detailed' && (
            <div>
              <label htmlFor="job-select" className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">
                Select a Job
              </label>
              <select
                id="job-select"
                value={selectedJobId}
                onChange={e => setSelectedJobId(e.target.value)}
                disabled={jobs.length === 0}
                className="w-full bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg p-3 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition disabled:opacity-50"
              >
                {jobs.length > 0 ? (
                  jobs.map(job => (
                    <option key={job.id} value={job.id}>
                      {job.jobId ? `${job.jobId} - ` : ''}{job.roleTitle}
                    </option>
                  ))
                ) : (
                  <option>No jobs available</option>
                )}
              </select>
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
            <button
              onClick={handleGenerateClick}
              disabled={reportType === 'detailed' && !selectedJobId}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white font-semibold py-3 px-4 rounded-lg hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors"
            >
              Generate Report
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};