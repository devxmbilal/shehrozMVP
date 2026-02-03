import React, { useState } from 'react';
import type { JobRecord } from '../types';
import { ChevronDownIcon } from './icons/ChevronDownIcon';

interface JobHistoryItemProps {
  job: JobRecord;
  onSelect: () => void;
}

const getJsDate = (date: any): Date | null => {
    if (!date) return null;
    // Check for Firestore Timestamp
    if (typeof date.toDate === 'function') {
        return date.toDate();
    }
    // Handle string or existing Date object
    return new Date(date);
}

export const JobHistoryItem: React.FC<JobHistoryItemProps> = ({ job, onSelect }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const createdAtDate = getJsDate(job.createdAt);
  const daysOpen = createdAtDate ? Math.floor((new Date().getTime() - createdAtDate.getTime()) / (1000 * 3600 * 24)) : 0;
  
  const getStatusColor = () => {
    if (daysOpen <= 30) return 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300';
    if (daysOpen <= 69) return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300';
    return 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300';
  };

  const completedCandidates = job.candidates.filter(c => c.status === 'completed');

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm transition-shadow hover:shadow-md">
      <div 
        className="flex items-center p-4 gap-4"
      >
        <div className="flex-grow cursor-pointer" onClick={onSelect}>
            <h4 className="font-bold text-slate-800 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">{job.jobId ? `${job.jobId} - ` : ''}{job.roleTitle}</h4>
            <p className="text-sm text-slate-500 dark:text-slate-400">
                Opened on: {createdAtDate ? createdAtDate.toLocaleDateString() : 'N/A'}
            </p>
        </div>
        <div className="flex items-center gap-4 flex-shrink-0">
            <div className="text-right hidden sm:block">
                <p className="font-bold text-slate-700 dark:text-slate-200">{completedCandidates.length}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Candidates</p>
            </div>
            <span className={`px-3 py-1 text-sm font-medium rounded-full ${getStatusColor()}`}>
                {daysOpen} days open
            </span>
             <button
                onClick={() => setIsExpanded(!isExpanded)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setIsExpanded(!isExpanded);
                    }
                }}
                aria-expanded={isExpanded}
                aria-controls={`history-details-${job.id}`}
                className="p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label={isExpanded ? "Collapse details" : "Expand details"}
             >
                <ChevronDownIcon className={`w-6 h-6 text-slate-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
             </button>
        </div>
      </div>
      
      {isExpanded && (
        <div
            id={`history-details-${job.id}`}
            className="p-4 border-t border-slate-200 dark:border-slate-700 animate-fade-in"
        >
          {completedCandidates.length > 0 ? (
            <div className="space-y-2">
                {completedCandidates.map(candidate => {
                    const displayName = candidate.name || candidate.fileName;
                    const evaluatedAtDate = getJsDate(candidate.evaluatedAt);
                    return (
                        <div key={candidate.id} className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-800/70 rounded-lg">
                            <div>
                                <p className="font-medium text-slate-700 dark:text-slate-200 truncate" title={displayName}>{displayName}</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">Evaluated: {evaluatedAtDate?.toLocaleDateString()}</p>
                            </div>
                            <div className="text-right flex-shrink-0 ml-4">
                                <p className="font-bold text-lg text-slate-800 dark:text-slate-100">{candidate.result?.score}%</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">Score</p>
                            </div>
                        </div>
                    );
                })}
            </div>
          ) : (
            <p className="text-center text-sm text-slate-500 dark:text-slate-400 py-4">
              No candidates have been evaluated for this position yet.
            </p>
          )}
        </div>
      )}
    </div>
  );
};