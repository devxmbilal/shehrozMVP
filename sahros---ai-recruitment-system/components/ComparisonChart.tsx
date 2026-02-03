import React from 'react';
import type { Candidate } from '../types';

interface ComparisonChartProps {
  candidates: Candidate[];
}

export const ComparisonChart: React.FC<ComparisonChartProps> = ({ candidates }) => {
  const evaluatedCandidates = candidates.filter(c => c.status === 'completed' && c.result).sort((a, b) => (b.result?.score || 0) - (a.result?.score || 0));

  if (evaluatedCandidates.length < 1) {
    return null;
  }

  const getBarColor = (score: number) => {
    if (score > 75) return 'bg-green-500';
    if (score > 50) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <div className="p-4 bg-slate-100 dark:bg-slate-900/50 rounded-xl animate-fade-in">
      <h3 className="text-lg font-semibold mb-4 text-slate-700 dark:text-slate-300">Candidate Score Comparison</h3>
      <div className="space-y-3">
        {evaluatedCandidates.map(candidate => {
            const displayName = candidate.name || candidate.fileName;
            return (
              <div key={candidate.id} className="grid grid-cols-5 items-center gap-3 text-sm">
                <p className="col-span-2 truncate text-slate-600 dark:text-slate-300 font-medium" title={displayName}>
                  {displayName}
                </p>
                <div className="col-span-3 bg-slate-200 dark:bg-slate-700 rounded-lg h-6">
                  <div
                    className={`flex items-center justify-end px-2 h-6 rounded-lg transition-all duration-700 ease-out ${getBarColor(candidate.result!.score)}`}
                    style={{ width: `${candidate.result!.score}%` }}
                  >
                    <span className="font-bold text-white text-xs">{candidate.result!.score}%</span>
                  </div>
                </div>
              </div>
            );
        })}
      </div>
    </div>
  );
};