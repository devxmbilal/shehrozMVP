'use client';

import React, { useState } from 'react';
import {
    BrainCircuit,
    AlertTriangle,
    Share2,
    CheckCircle,
    XCircle,
    Mail,
    Loader2,
    User,
    GraduationCap,
    Briefcase,
    FolderGit2,
    Award,
    MapPin,
    Phone,
    Sparkles,
} from 'lucide-react';
import { Candidate } from '@/types';
import { candidatesApi } from '@/lib/api';
import InterviewQuestionsDisplay from './InterviewQuestionsDisplay';

const DimensionBar = ({ label, score, justification }: { label: string; score: number; justification: string }) => {
    const getColor = (s: number) => {
        if (s > 75) return 'text-green-500';
        if (s > 50) return 'text-yellow-500';
        return 'text-red-500';
    };

    const getBgColor = (s: number) => {
        if (s > 75) return 'bg-green-500';
        if (s > 50) return 'bg-yellow-500';
        return 'bg-red-500';
    };

    return (
        <div className="space-y-3">
            <div className="flex justify-between items-center">
                <span className="text-[10px] font-black uppercase tracking-widest opacity-40">{label}</span>
                <span className={`text-sm font-black ${getColor(score)}`}>{score}%</span>
            </div>
            <div className="w-full bg-slate-500/10 rounded-full h-1.5 overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-1000 ${getBgColor(score)}`} style={{ width: `${score}%` }}></div>
            </div>
            <p className="text-[9px] font-bold italic opacity-40 leading-relaxed tracking-tight">{justification}</p>
        </div>
    );
};

interface CandidateAnalysisDisplayProps {
    candidate: Candidate;
    onSelect?: (candidate: Candidate) => void;
    onReject?: (candidate: Candidate) => void;
    showActions?: boolean;
    isLoading?: boolean;
}

export default function CandidateAnalysisDisplay({
    candidate,
    onSelect,
    onReject,
    showActions = true,
    isLoading = false
}: CandidateAnalysisDisplayProps) {
    const [showRejectConfirm, setShowRejectConfirm] = useState(false);
    const [questions, setQuestions] = useState<string[] | null>(null);
    const [loadingQuestions, setLoadingQuestions] = useState(false);

    React.useEffect(() => {
        const fetchQuestions = async () => {
            if (!candidate._id) return;
            try {
                setLoadingQuestions(true);
                const res = await candidatesApi.getSuggestedQuestions(candidate._id);
                setQuestions(res.data.questions);
            } catch (err) {
                console.error('Failed to fetch suggested questions:', err);
            } finally {
                setLoadingQuestions(false);
            }
        };
        fetchQuestions();
    }, [candidate._id]);

    const evalRes = (candidate as any).aiAnalysis || (candidate as any).result;

    if (!evalRes) return <div className="text-center py-10 opacity-20">No analysis data available</div>;

    const handleSelect = () => {
        if (onSelect) {
            onSelect(candidate);
        }
    };

    const handleReject = () => {
        if (onReject) {
            onReject(candidate);
            setShowRejectConfirm(false);
        }
    };

    const overallScore = evalRes.matchScore ||
        (evalRes.dimensionScores ?
            Math.round((evalRes.dimensionScores.technicalFit?.score +
                evalRes.dimensionScores.experienceQuality?.score +
                evalRes.dimensionScores.culturalFit?.score) / 3) : 0);

    return (
        <div className="space-y-8 animate-fadeIn max-h-[80vh] overflow-y-auto pr-2">
            {/* Action Buttons - Top */}
            {showActions && (onSelect || onReject) && (
                <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-500/5 border border-slate-500/10 sticky top-0 z-10" style={{ background: 'var(--surface)' }}>
                    <div className="flex items-center gap-4">
                        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black relative overflow-hidden ${overallScore >= 75 ? 'bg-green-600/20 text-green-500 ring-2 ring-green-500/30' :
                            overallScore >= 50 ? 'bg-yellow-600/20 text-yellow-500' :
                                overallScore >= 40 ? 'bg-orange-600/20 text-orange-500' :
                                    'bg-red-600/20 text-red-500'
                            }`}>
                            {overallScore >= 75 && (
                                <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-transparent animate-pulse"></div>
                            )}
                            <span className="relative z-10">{overallScore}%</span>
                        </div>
                        <div className="flex-1">
                            <div className="flex items-center gap-3">
                                <p className="font-black text-lg">{candidate.name || 'Unknown Candidate'}</p>
                                {overallScore >= 75 && (
                                    <span className="px-2 py-1 bg-green-600 text-white text-[8px] font-black uppercase tracking-widest rounded">
                                        ✓ SELECT
                                    </span>
                                )}
                                {overallScore < 40 && (
                                    <span className="px-2 py-1 bg-red-600 text-white text-[8px] font-black uppercase tracking-widest rounded">
                                        ✗ REJECT
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center gap-4 mt-1">
                                {evalRes.phone && (
                                    <span className="text-[10px] font-bold opacity-50 flex items-center gap-1">
                                        <Phone className="w-3 h-3" /> {evalRes.phone}
                                    </span>
                                )}
                                {evalRes.location && (
                                    <span className="text-[10px] font-bold opacity-50 flex items-center gap-1">
                                        <MapPin className="w-3 h-3" /> {evalRes.location}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    {!showRejectConfirm ? (
                        <div className="flex gap-3">
                            <button
                                onClick={() => setShowRejectConfirm(true)}
                                disabled={isLoading}
                                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-red-600/10 text-red-600 border border-red-600/20 text-[10px] font-black uppercase tracking-widest hover:bg-red-600/20 transition-all disabled:opacity-50"
                            >
                                <XCircle className="w-4 h-4" />
                                Reject
                            </button>
                            <button
                                onClick={handleSelect}
                                disabled={isLoading}
                                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-all disabled:opacity-50"
                            >
                                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                                Select & Invite
                            </button>
                        </div>
                    ) : (
                        <div className="flex items-center gap-3">
                            <span className="text-[10px] font-bold opacity-60">Confirm rejection?</span>
                            <button
                                onClick={() => setShowRejectConfirm(false)}
                                className="px-4 py-2 rounded-lg border border-slate-500/20 text-[10px] font-black uppercase tracking-widest hover:bg-slate-500/10 transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleReject}
                                disabled={isLoading}
                                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-red-700 transition-all disabled:opacity-50"
                            >
                                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                                Yes, Reject
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* Profile Summary Section - NEW */}
            {evalRes.profileSummary && (
                <div className="p-6 rounded-2xl bg-blue-600/5 border border-blue-600/10">
                    <h3 className="text-[10px] font-black uppercase tracking-widest mb-4 text-blue-600 flex items-center gap-2">
                        <User className="w-4 h-4" /> PROFILE SUMMARY
                    </h3>
                    <p className="text-sm font-medium leading-relaxed mb-4 opacity-90">{evalRes.profileSummary.about}</p>
                    <div className="grid grid-cols-3 gap-4">
                        <div className="p-3 rounded-xl bg-blue-600/10">
                            <span className="text-[9px] font-black uppercase tracking-widest opacity-50 block mb-1">Current Role</span>
                            <span className="text-xs font-bold">{evalRes.profileSummary.currentRole || 'N/A'}</span>
                        </div>
                        <div className="p-3 rounded-xl bg-blue-600/10">
                            <span className="text-[9px] font-black uppercase tracking-widest opacity-50 block mb-1">Experience</span>
                            <span className="text-xs font-bold">{evalRes.profileSummary.yearsOfExperience || 'N/A'}</span>
                        </div>
                        <div className="p-3 rounded-xl bg-blue-600/10">
                            <span className="text-[9px] font-black uppercase tracking-widest opacity-50 block mb-1">Career Highlight</span>
                            <span className="text-xs font-bold">{evalRes.profileSummary.careerHighlight || 'N/A'}</span>
                        </div>
                    </div>
                </div>
            )}

            {/* Education & Certifications - NEW */}
            {(evalRes.education?.length > 0 || evalRes.certifications?.length > 0) && (
                <div className="p-6 rounded-2xl bg-purple-600/5 border border-purple-600/10">
                    <h3 className="text-[10px] font-black uppercase tracking-widest mb-4 text-purple-600 flex items-center gap-2">
                        <GraduationCap className="w-4 h-4" /> EDUCATION & QUALIFICATIONS
                    </h3>
                    {evalRes.education?.length > 0 && (
                        <div className="space-y-3 mb-4">
                            {evalRes.education.map((edu: any, idx: number) => (
                                <div key={idx} className="flex items-start gap-3 p-3 rounded-xl bg-purple-600/10">
                                    <div className="w-8 h-8 rounded-lg bg-purple-600/20 flex items-center justify-center text-purple-600 font-black text-xs">
                                        {idx + 1}
                                    </div>
                                    <div className="flex-1">
                                        <p className="text-sm font-bold">{edu.degree} in {edu.field}</p>
                                        <p className="text-xs font-medium opacity-60">{edu.institution} • {edu.year}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                    {evalRes.certifications?.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                            {evalRes.certifications.map((cert: string, idx: number) => (
                                <span key={idx} className="px-3 py-1.5 bg-purple-600/20 text-purple-600 text-[10px] font-bold rounded-lg flex items-center gap-1">
                                    <Award className="w-3 h-3" /> {cert}
                                </span>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Work Experience - NEW */}
            {evalRes.workExperience?.length > 0 && (
                <div className="p-6 rounded-2xl bg-emerald-600/5 border border-emerald-600/10">
                    <h3 className="text-[10px] font-black uppercase tracking-widest mb-4 text-emerald-600 flex items-center gap-2">
                        <Briefcase className="w-4 h-4" /> WORK EXPERIENCE
                    </h3>
                    <div className="space-y-4">
                        {evalRes.workExperience.map((exp: any, idx: number) => (
                            <div key={idx} className="p-4 rounded-xl bg-emerald-600/10 border-l-4 border-emerald-600">
                                <div className="flex items-center justify-between mb-2">
                                    <p className="text-sm font-black">{exp.role}</p>
                                    <span className="text-[10px] font-bold opacity-60">{exp.duration}</span>
                                </div>
                                <p className="text-xs font-bold text-emerald-600 mb-2">{exp.company}</p>
                                {exp.highlights?.length > 0 && (
                                    <ul className="space-y-1">
                                        {exp.highlights.map((h: string, i: number) => (
                                            <li key={i} className="text-xs font-medium opacity-70 flex items-start gap-2">
                                                <span className="text-emerald-600 mt-1">•</span> {h}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Projects - NEW */}
            {evalRes.projects?.length > 0 && (
                <div className="p-6 rounded-2xl bg-orange-600/5 border border-orange-600/10">
                    <h3 className="text-[10px] font-black uppercase tracking-widest mb-4 text-orange-600 flex items-center gap-2">
                        <FolderGit2 className="w-4 h-4" /> PROJECTS
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {evalRes.projects.map((proj: any, idx: number) => (
                            <div key={idx} className="p-4 rounded-xl bg-orange-600/10">
                                <p className="text-sm font-black mb-1">{proj.name}</p>
                                <p className="text-xs font-medium opacity-70 mb-2">{proj.description}</p>
                                <div className="flex flex-wrap gap-1 mb-2">
                                    {proj.technologies?.map((tech: string, i: number) => (
                                        <span key={i} className="px-2 py-0.5 bg-orange-600/20 text-orange-600 text-[9px] font-bold rounded">
                                            {tech}
                                        </span>
                                    ))}
                                </div>
                                {proj.impact && (
                                    <p className="text-[10px] font-bold text-orange-600 italic">📈 {proj.impact}</p>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                {/* Metrics & Flags */}
                <div className="lg:col-span-1 space-y-8">
                    {/* Dimension Scores */}
                    <div className="space-y-6">
                        {evalRes.dimensionScores && (
                            <>
                                <DimensionBar label="Technical Fit" score={evalRes.dimensionScores.technicalFit.score} justification={evalRes.dimensionScores.technicalFit.justification} />
                                <DimensionBar label="Experience Quality" score={evalRes.dimensionScores.experienceQuality.score} justification={evalRes.dimensionScores.experienceQuality.justification} />
                                <DimensionBar label="Cultural Fit" score={evalRes.dimensionScores.culturalFit.score} justification={evalRes.dimensionScores.culturalFit.justification} />
                            </>
                        )}
                    </div>

                    {/* Red Flags */}
                    {evalRes.structuredAnalysis?.potentialRedFlags?.length > 0 && (
                        <div className="p-5 rounded-2xl bg-red-600/[0.03] border border-red-600/10 relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-16 h-16 bg-red-600/5 blur-2xl"></div>
                            <h3 className="text-[9px] font-black text-red-600 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <AlertTriangle className="w-3.5 h-3.5" /> ANOMALIES
                            </h3>
                            <ul className="space-y-3">
                                {evalRes.structuredAnalysis.potentialRedFlags.map((flag: string, idx: number) => (
                                    <li key={idx} className="text-[9px] font-bold text-red-600 uppercase tracking-tight leading-relaxed italic opacity-70">
                                        ● {flag}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>

                {/* Synthesis & Breakdowns */}
                <div className="lg:col-span-3 space-y-8">
                    {/* Executive Summary */}
                    <div className="relative">
                        <h3 className="text-[9px] font-black uppercase tracking-widest mb-4 opacity-30 flex items-center gap-3">
                            EXECUTIVE SYNTHESIS
                            <div className="h-px flex-1 bg-slate-500/5"></div>
                        </h3>
                        <p className="text-base font-bold italic leading-relaxed opacity-80" style={{ color: 'var(--text)' }}>
                            "{evalRes.executiveSummary || 'No synthesis generated.'}"
                        </p>
                    </div>

                    {/* Technical Skills Match */}
                    <div className="space-y-4">
                        <h3 className="text-[9px] font-black uppercase tracking-widest opacity-30">TECHNICAL SPECTRUM</h3>
                        <div className="flex flex-wrap gap-2">
                            {evalRes.structuredAnalysis?.technicalSkillsMatch?.map((item: any, i: number) => (
                                <div key={i} className="flex items-center gap-3 p-2 px-3 rounded-xl bg-slate-500/5 border border-slate-500/10">
                                    <span className="text-[10px] font-black uppercase tracking-tight">{item.skill}</span>
                                    <span className={`text-[8px] font-black px-1.5 py-0.5 rounded uppercase ${item.proficiency === 'Expert' ? 'bg-green-600/20 text-green-500' :
                                        item.proficiency === 'Proficient' ? 'bg-blue-600/20 text-blue-500' :
                                            item.proficiency === 'Familiar' ? 'bg-yellow-600/20 text-yellow-500' :
                                                'bg-slate-600/20 text-slate-500'
                                        }`}>{item.proficiency}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Soft Skills */}
                    {evalRes.structuredAnalysis?.softSkills?.length > 0 && (
                        <div className="space-y-4">
                            <h3 className="text-[9px] font-black uppercase tracking-widest opacity-30">SOFT SKILLS</h3>
                            <div className="flex flex-wrap gap-2">
                                {evalRes.structuredAnalysis.softSkills.map((skill: string, idx: number) => (
                                    <span key={idx} className="px-3 py-1.5 bg-blue-600/10 text-blue-600 text-[10px] font-bold rounded-lg border border-blue-600/10">
                                        {skill}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Cross Functional Pivot Analysis */}
                    {evalRes.crossFunctionalAnalysis && (
                        <div className={`p-5 rounded-2xl border transition-all ${evalRes.crossFunctionalAnalysis.isPivot ? 'bg-indigo-600/[0.05] border-indigo-600/10' : 'bg-slate-500/[0.03] border-slate-500/10'
                            }`}>
                            <h3 className="text-[9px] font-black uppercase tracking-widest mb-4 flex items-center gap-3" style={{ color: evalRes.crossFunctionalAnalysis.isPivot ? 'var(--indigo-400)' : 'var(--text)' }}>
                                {evalRes.crossFunctionalAnalysis.isPivot ? '🔄 CROSS-FUNCTIONAL PIVOT' : '➡️ CAREER TRAJECTORY'}
                            </h3>
                            <p className="text-sm font-bold italic opacity-70 mb-4 leading-relaxed">
                                {evalRes.crossFunctionalAnalysis.analysis}
                            </p>
                            <div className="flex flex-wrap gap-2 text-center">
                                {evalRes.crossFunctionalAnalysis.transferableSkills?.map((skill: string, idx: number) => (
                                    <span key={idx} className="p-1 px-3 rounded-lg bg-slate-500/10 border border-slate-500/10 text-[8px] font-black uppercase tracking-widest opacity-60">
                                        {skill}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Dynamic Interview Questions Section */}
            <div className="p-8 rounded-[2rem] bg-slate-500/[0.03] border border-slate-500/10 relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/5 rounded-full blur-[100px] -mr-32 -mt-32"></div>

                <div className="flex items-center justify-between mb-8">
                    <h3 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-30 flex items-center gap-3">
                        <Sparkles className="w-4 h-4 text-blue-500" /> Dynamic Interview Strategy
                    </h3>
                    {loadingQuestions && (
                        <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-blue-500">
                            <Loader2 className="w-3 h-3 animate-spin" /> Tailoring Questions...
                        </div>
                    )}
                </div>

                {questions ? (
                    <InterviewQuestionsDisplay questions={questions} />
                ) : !loadingQuestions ? (
                    <div className="p-6 rounded-2xl bg-red-500/5 border border-red-500/10 text-center">
                        <p className="text-[10px] font-black uppercase tracking-widest text-red-500/60">Failed to load suggested questions</p>
                    </div>
                ) : null}
            </div>
        </div>
    );
}
