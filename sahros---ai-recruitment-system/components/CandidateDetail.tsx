
import React from 'react';
import type { Candidate, SkillMatch } from '../types';
import { UserCircleIcon } from './icons/UserCircleIcon';

interface CandidateDetailProps {
  candidate: Candidate;
}

const getProficiencyColor = (proficiency: SkillMatch['proficiency']) => {
  switch (proficiency) {
    case 'Expert': return 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300';
    case 'Proficient': return 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300';
    case 'Familiar': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300';
    case 'Mentioned': return 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300';
    default: return 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300';
  }
};

const DimensionBar: React.FC<{ label: string; score: number; justification: string }> = ({ label, score, justification }) => {
    const getColor = (s: number) => {
        if (s > 75) return 'bg-green-500';
        if (s > 50) return 'bg-yellow-500';
        return 'bg-red-500';
    };

    return (
        <div className="mb-4">
            <div className="flex justify-between items-center mb-1">
                <span className="font-semibold text-sm text-slate-700 dark:text-slate-300">{label}</span>
                <span className="font-bold text-sm text-slate-700 dark:text-slate-200">{score}%</span>
            </div>
            <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 mb-2">
                <div className={`h-2 rounded-full ${getColor(score)}`} style={{ width: `${score}%` }}></div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 italic">{justification}</p>
        </div>
    );
};


export const CandidateDetail: React.FC<CandidateDetailProps> = ({ candidate }) => {
  if (!candidate.result) return null;

  // Destructure with fallbacks for legacy data
  const { 
      executiveSummary, 
      structuredAnalysis,
      dimensionScores,
      crossFunctionalAnalysis
  } = candidate.result;

  return (
    <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-b-xl border-t border-slate-200 dark:border-slate-700 space-y-6 animate-fade-in">
      
      {/* Header Section */}
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 bg-slate-200 dark:bg-slate-700 rounded-full flex items-center justify-center flex-shrink-0">
          {candidate.pictureUrl ? (
            <img src={candidate.pictureUrl} alt={candidate.name || candidate.fileName} className="w-full h-full rounded-full object-cover" />
          ) : (
            <UserCircleIcon className="w-10 h-10 text-slate-400" />
          )}
        </div>
        <div>
          <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">{candidate.name || candidate.fileName}</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">Overall Weighted Score: <span className="font-bold text-blue-600 dark:text-blue-400">{candidate.result.score}%</span></p>
        </div>
      </div>
      
      {/* Dimension Scores (New) */}
      {dimensionScores && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
             <DimensionBar label="Technical Fit" score={dimensionScores.technicalFit.score} justification={dimensionScores.technicalFit.justification} />
             <DimensionBar label="Experience Quality" score={dimensionScores.experienceQuality.score} justification={dimensionScores.experienceQuality.justification} />
             <DimensionBar label="Cultural & Soft Skills" score={dimensionScores.culturalFit.score} justification={dimensionScores.culturalFit.justification} />
          </div>
      )}

      {/* Executive Summary */}
      <div>
        <h4 className="font-semibold text-slate-700 dark:text-slate-300 mb-1">Executive Summary</h4>
        <p className="text-slate-600 dark:text-slate-400 text-sm">{executiveSummary}</p>
      </div>

      {/* Cross Functional Analysis (New) */}
      {crossFunctionalAnalysis && (
        <div className={`p-4 rounded-xl border ${crossFunctionalAnalysis.isPivot ? 'bg-indigo-50 border-indigo-200 dark:bg-indigo-900/20 dark:border-indigo-800' : 'bg-slate-100 border-slate-200 dark:bg-slate-800 dark:border-slate-700'}`}>
            <h4 className="font-bold text-indigo-700 dark:text-indigo-300 mb-2 flex items-center gap-2">
                {crossFunctionalAnalysis.isPivot ? '🔄 Cross-Functional / Pivot Analysis' : '➡️ Career Trajectory Analysis'}
            </h4>
            <p className="text-sm text-slate-700 dark:text-slate-300 mb-3">{crossFunctionalAnalysis.analysis}</p>
            
            <h5 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-2">Transferable Skills Detected:</h5>
            <div className="flex flex-wrap gap-2">
                {crossFunctionalAnalysis.transferableSkills.map((skill, idx) => (
                    <span key={idx} className="px-2 py-1 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-xs rounded text-slate-700 dark:text-slate-200 shadow-sm">
                        {skill}
                    </span>
                ))}
            </div>
        </div>
      )}
      
      {/* Experience Analysis (STAR Method) */}
      <div>
        <h4 className="font-semibold text-slate-700 dark:text-slate-300 mb-1">Experience Analysis (STAR Method)</h4>
        <p className="text-slate-600 dark:text-slate-400 text-sm">{structuredAnalysis.experienceRelevance}</p>
      </div>

      {/* Technical Skills */}
      <div>
        <h4 className="font-semibold text-slate-700 dark:text-slate-300 mb-2">Technical Skills Breakdown</h4>
        <div className="flex flex-wrap gap-2">
          {structuredAnalysis.technicalSkillsMatch.length > 0 ? (
            structuredAnalysis.technicalSkillsMatch.map((match, index) => (
              <div key={index} className="flex items-center gap-2 px-3 py-1 bg-white dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-full">
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">{match.skill}</span>
                <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${getProficiencyColor(match.proficiency)}`}>
                  {match.proficiency}
                </span>
              </div>
            ))
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">No specific technical skills were analyzed.</p>
          )}
        </div>
      </div>
      
      {/* Achievements */}
      <div>
        <h4 className="font-semibold text-slate-700 dark:text-slate-300 mb-1">Key Achievements & Impact</h4>
        <p className="text-slate-600 dark:text-slate-400 text-sm whitespace-pre-wrap">{structuredAnalysis.achievementsAndImpact}</p>
      </div>

      {/* Soft Skills */}
      <div>
        <h4 className="font-semibold text-slate-700 dark:text-slate-300 mb-2">Soft Skills</h4>
        <div className="flex flex-wrap gap-2">
          {structuredAnalysis.softSkills.length > 0 ? (
            structuredAnalysis.softSkills.map((skill, index) => (
              <span key={index} className="px-3 py-1 bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-200 text-sm font-medium rounded-full">
                {skill}
              </span>
            ))
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">No specific soft skills were inferred.</p>
          )}
        </div>
      </div>
      
      {/* Red Flags */}
      {structuredAnalysis.potentialRedFlags.length > 0 && (
        <div className="bg-red-50 dark:bg-red-900/10 p-4 rounded-lg border border-red-100 dark:border-red-900/30">
          <h4 className="font-semibold text-red-600 dark:text-red-400 mb-2 flex items-center gap-2">
            Potential Areas of Concern
          </h4>
          <ul className="list-disc list-inside space-y-1">
            {structuredAnalysis.potentialRedFlags.map((flag, index) => (
              <li key={index} className="text-sm text-red-600 dark:text-red-400">
                {flag}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
