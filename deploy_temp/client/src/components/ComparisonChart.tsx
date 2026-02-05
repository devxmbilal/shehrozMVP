import React from 'react';
import { Candidate } from '@/types';

interface ComparisonChartProps {
    candidates: Candidate[];
}

export default function ComparisonChart({ candidates }: ComparisonChartProps) {
    const evaluatedCandidates = [...candidates]
        .filter(c => c.compatibilityScore !== undefined)
        .sort((a, b) => (b.compatibilityScore || 0) - (a.compatibilityScore || 0))
        .slice(0, 5); // Show top 5

    if (evaluatedCandidates.length < 1) return null;

    return (
        <div className="bg-slate-500/[0.02] p-8 rounded-3xl border border-slate-500/10 animate-fadeIn">
            <h3 className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-8 flex items-center gap-3">
                <div className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-pulse"></div>
                Intelligence Comparison Matrix
            </h3>

            <div className="space-y-6">
                {evaluatedCandidates.map((candidate, idx) => (
                    <div key={candidate._id} className="space-y-2 group">
                        <div className="flex justify-between items-end px-2">
                            <span className="text-[10px] font-black uppercase tracking-tight opacity-60 group-hover:opacity-100 transition-opacity">
                                {candidate.name}
                            </span>
                            <span className="text-xs font-black text-blue-600">
                                {candidate.compatibilityScore}%
                            </span>
                        </div>
                        <div className="h-4 bg-slate-500/5 rounded-full overflow-hidden p-0.5 border border-slate-500/5 relative">
                            <div
                                className="h-full rounded-full transition-all duration-1000 ease-out relative overflow-hidden"
                                style={{
                                    width: `${candidate.compatibilityScore}%`,
                                    background: `linear-gradient(90deg, #2563eb ${100 - (idx * 15)}%, #3b82f6 100%)`
                                }}
                            >
                                <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent"></div>
                                <div className="absolute inset-0 animate-shimmer bg-gradient-to-r from-transparent via-white/10 to-transparent transform -translate-x-full"></div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
