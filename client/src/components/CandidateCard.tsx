import React, { useState } from 'react';
import {
    ChevronDown,
    ChevronUp,
    CheckCircle2,
    XCircle,
    Loader2,
    Target,
    TrendingUp,
    Users,
    Award,
    AlertTriangle,
    Sparkles,
    Mail
} from 'lucide-react';

interface CandidateCardProps {
    candidate: any;
    onSelect?: (candidate: any) => void;
    onReject?: (candidate: any) => void;
    isExpanded?: boolean;
    onToggleExpand?: () => void;
    actionLoading?: boolean;
}

export default function CandidateCard({
    candidate,
    onSelect,
    onReject,
    isExpanded = false,
    onToggleExpand,
    actionLoading = false
}: CandidateCardProps) {
    const [showRejectConfirm, setShowRejectConfirm] = useState(false);

    const evalRes = candidate.aiAnalysis || candidate.result;
    const overallScore = candidate.compatibilityScore || evalRes?.matchScore || 0;

    // Determine score category
    const getScoreCategory = (score: number) => {
        if (score >= 75) return {
            color: 'green',
            label: 'Excellent Match',
            bgClass: 'bg-green-600/10',
            textClass: 'text-green-600',
            borderClass: 'border-green-500/30',
            ringClass: 'ring-green-500/20',
            badgeClass: 'bg-green-600'
        };
        if (score >= 50) return {
            color: 'yellow',
            label: 'Good Potential',
            bgClass: 'bg-yellow-600/10',
            textClass: 'text-yellow-600',
            borderClass: 'border-yellow-500/30',
            ringClass: 'ring-yellow-500/20',
            badgeClass: 'bg-yellow-600'
        };
        if (score >= 40) return {
            color: 'orange',
            label: 'Moderate Fit',
            bgClass: 'bg-orange-600/10',
            textClass: 'text-orange-600',
            borderClass: 'border-orange-500/30',
            ringClass: 'ring-orange-500/20',
            badgeClass: 'bg-orange-600'
        };
        return {
            color: 'red',
            label: 'Low Match',
            bgClass: 'bg-red-600/10',
            textClass: 'text-red-600',
            borderClass: 'border-red-500/30',
            ringClass: 'ring-red-500/20',
            badgeClass: 'bg-red-600'
        };
    };

    const category = getScoreCategory(overallScore);

    // Get dimension scores
    const technicalScore = evalRes?.dimensionScores?.technicalFit?.score || 0;
    const experienceScore = evalRes?.dimensionScores?.experienceQuality?.score || 0;
    const culturalScore = evalRes?.dimensionScores?.culturalFit?.score || 0;

    const handleSelect = () => {
        if (onSelect && !actionLoading) {
            onSelect(candidate);
        }
    };

    const handleReject = () => {
        if (onReject && !actionLoading) {
            onReject(candidate);
            setShowRejectConfirm(false);
        }
    };

    return (
        <div className="space-y-4">
            {/* Header Card - Proper Layout */}
            <div className={`p-5 rounded-2xl border-2 transition-all overflow-hidden ${category.borderClass} ${category.bgClass} backdrop-blur-sm`}>
                {/* Top Row: Score + Name */}
                <div className="flex items-start gap-4 mb-4">
                    {/* Score Badge */}
                    <div className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex-shrink-0 ${category.bgClass} border-2 ${category.borderClass} flex items-center justify-center`}>
                        <span className={`text-2xl sm:text-3xl font-black ${category.textClass}`}>
                            {overallScore}%
                        </span>
                    </div>

                    {/* Name & Status Badges */}
                    <div className="flex-1 min-w-0">
                        <h3 className="text-lg sm:text-xl font-black uppercase tracking-tight mb-2 truncate" style={{ color: 'var(--text)' }}>
                            {candidate.name || 'Unknown Candidate'}
                        </h3>
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest ${category.badgeClass} text-white`}>
                                {category.label}
                            </span>
                            {overallScore >= 75 && (
                                <span className="px-2 py-1 bg-green-600 text-white text-[8px] font-black uppercase tracking-widest rounded-lg flex items-center gap-1">
                                    <CheckCircle2 className="w-3 h-3" />
                                    RECOMMEND
                                </span>
                            )}
                            {overallScore < 40 && (
                                <span className="px-2 py-1 bg-red-600 text-white text-[8px] font-black uppercase tracking-widest rounded-lg flex items-center gap-1">
                                    <XCircle className="w-3 h-3" />
                                    NOT RECOMMENDED
                                </span>
                            )}
                            <span className="text-[8px] font-bold uppercase tracking-widest opacity-40 italic">
                                Analysis Complete
                            </span>
                        </div>
                    </div>
                </div>

                {/* Action Buttons Row - Below Name Section */}
                {(onSelect || onReject) && (
                    <div className="pt-4 border-t border-slate-500/10">
                        {!showRejectConfirm ? (
                            <div className="flex items-center gap-3 flex-wrap">
                                {onReject && (
                                    <button
                                        onClick={() => setShowRejectConfirm(true)}
                                        disabled={actionLoading}
                                        className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-red-600/10 text-red-600 border border-red-600/20 text-[10px] font-black uppercase tracking-widest hover:bg-red-600/20 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                                    >
                                        <XCircle className="w-4 h-4" />
                                        Reject
                                    </button>
                                )}
                                {onSelect && (
                                    <button
                                        onClick={handleSelect}
                                        disabled={actionLoading}
                                        className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 text-[10px] font-black uppercase tracking-widest hover:bg-emerald-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                                    >
                                        {actionLoading ? (
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                        ) : (
                                            <CheckCircle2 className="w-4 h-4" />
                                        )}
                                        Select & Invite
                                    </button>
                                )}
                            </div>
                        ) : (
                            <div className="flex items-center gap-3 flex-wrap">
                                <span className="text-[10px] font-bold opacity-60">Confirm rejection?</span>
                                <button
                                    onClick={() => setShowRejectConfirm(false)}
                                    className="px-4 py-2 rounded-lg border border-slate-500/20 text-[10px] font-black uppercase tracking-widest hover:bg-slate-500/10 transition-all"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleReject}
                                    disabled={actionLoading}
                                    className="px-4 py-2 rounded-lg bg-red-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-red-700 transition-all disabled:opacity-50"
                                >
                                    {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Yes, Reject'}
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-3 gap-4">
                {/* Technical Fit */}
                <MetricCard
                    title="Technical Fit"
                    score={technicalScore}
                    icon={Target}
                    description={evalRes?.dimensionScores?.technicalFit?.justification}
                />

                {/* Experience Quality */}
                <MetricCard
                    title="Experience Quality"
                    score={experienceScore}
                    icon={TrendingUp}
                    description={evalRes?.dimensionScores?.experienceQuality?.justification}
                />

                {/* Cultural Fit */}
                <MetricCard
                    title="Cultural Fit"
                    score={culturalScore}
                    icon={Users}
                    description={evalRes?.dimensionScores?.culturalFit?.justification}
                />
            </div>

            {/* Expandable Details */}
            {onToggleExpand && (
                <button
                    onClick={onToggleExpand}
                    className="w-full p-4 rounded-xl bg-slate-500/5 border border-slate-500/10 hover:bg-slate-500/10 transition-all flex items-center justify-between group"
                >
                    <span className="text-[10px] font-black uppercase tracking-widest opacity-60 group-hover:opacity-100">
                        {isExpanded ? 'Hide' : 'View'} Detailed Analysis
                    </span>
                    {isExpanded ? (
                        <ChevronUp className="w-4 h-4 opacity-60 group-hover:opacity-100" />
                    ) : (
                        <ChevronDown className="w-4 h-4 opacity-60 group-hover:opacity-100" />
                    )}
                </button>
            )}

            {/* Expanded Content */}
            {isExpanded && evalRes && (
                <div className="space-y-6 animate-fadeIn">
                    {/* Executive Summary */}
                    {evalRes.executiveSummary && (
                        <div className="p-6 rounded-2xl bg-gradient-to-br from-blue-600/10 via-indigo-600/10 to-purple-600/10 border border-blue-500/20">
                            <div className="flex items-center gap-3 mb-4">
                                <Sparkles className="w-5 h-5 text-blue-600" />
                                <h4 className="text-sm font-black uppercase tracking-widest text-blue-600">
                                    Executive Summary
                                </h4>
                            </div>
                            <p className="text-base font-bold italic leading-relaxed opacity-80">
                                "{evalRes.executiveSummary}"
                            </p>
                        </div>
                    )}

                    {/* Technical Skills */}
                    {evalRes.structuredAnalysis?.technicalSkillsMatch?.length > 0 && (
                        <div className="p-6 rounded-2xl bg-slate-500/5 border border-slate-500/10">
                            <h4 className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-4">
                                Technical Skills Match
                            </h4>
                            <div className="flex flex-wrap gap-3">
                                {evalRes.structuredAnalysis.technicalSkillsMatch.map((item: any, i: number) => (
                                    <div
                                        key={i}
                                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-500/10 border border-slate-500/10"
                                    >
                                        <span className="text-[10px] font-black uppercase">{item.skill}</span>
                                        <span className={`text-[8px] font-black px-2 py-0.5 rounded uppercase ${item.proficiency === 'Expert' ? 'bg-green-600/20 text-green-600' :
                                            item.proficiency === 'Proficient' ? 'bg-blue-600/20 text-blue-600' :
                                                item.proficiency === 'Familiar' ? 'bg-yellow-600/20 text-yellow-600' :
                                                    'bg-slate-600/20 text-slate-600'
                                            }`}>
                                            {item.proficiency}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Red Flags */}
                    {evalRes.structuredAnalysis?.potentialRedFlags?.length > 0 && (
                        <div className="p-6 rounded-2xl bg-red-600/5 border border-red-600/20">
                            <div className="flex items-center gap-3 mb-4">
                                <AlertTriangle className="w-5 h-5 text-red-600" />
                                <h4 className="text-sm font-black uppercase tracking-widest text-red-600">
                                    Potential Red Flags
                                </h4>
                            </div>
                            <ul className="space-y-2">
                                {evalRes.structuredAnalysis.potentialRedFlags.map((flag: string, i: number) => (
                                    <li key={i} className="flex items-start gap-3 text-sm font-bold text-red-600">
                                        <div className="w-1.5 h-1.5 rounded-full bg-red-600 mt-2"></div>
                                        <span className="flex-1">{flag}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* Achievements */}
                    {evalRes.structuredAnalysis?.achievementsAndImpact && (
                        <div className="p-6 rounded-2xl bg-emerald-600/5 border border-emerald-600/20">
                            <div className="flex items-center gap-3 mb-4">
                                <Award className="w-5 h-5 text-emerald-600" />
                                <h4 className="text-sm font-black uppercase tracking-widest text-emerald-600">
                                    Key Achievements
                                </h4>
                            </div>
                            <p className="text-sm font-bold leading-relaxed opacity-70">
                                {evalRes.structuredAnalysis.achievementsAndImpact}
                            </p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

// Metric Card Sub-component
interface MetricCardProps {
    title: string;
    score: number;
    icon: React.ElementType;
    description?: string;
}

function MetricCard({ title, score, icon: Icon, description }: MetricCardProps) {
    const getColor = (s: number) => {
        if (s >= 75) return 'text-green-600';
        if (s >= 50) return 'text-yellow-600';
        if (s >= 40) return 'text-orange-600';
        return 'text-red-600';
    };

    const getBgColor = (s: number) => {
        if (s >= 75) return 'bg-green-600';
        if (s >= 50) return 'bg-yellow-600';
        if (s >= 40) return 'bg-orange-600';
        return 'bg-red-600';
    };

    return (
        <div className="p-4 rounded-2xl bg-slate-500/5 border border-slate-500/10 hover:border-blue-500/30 transition-all group overflow-hidden">
            <div className="flex items-center gap-2 mb-3">
                <div className={`p-2 rounded-xl flex-shrink-0 ${getColor(score).replace('text-', 'bg-').replace('600', '600/20')}`}>
                    <Icon className={`w-4 h-4 ${getColor(score)}`} />
                </div>
                <h4 className="text-[9px] font-black uppercase tracking-wide opacity-60 group-hover:opacity-100 truncate">
                    {title}
                </h4>
            </div>

            <div className="mb-2">
                <span className={`text-2xl font-black ${getColor(score)}`}>{score}%</span>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-slate-500/10 rounded-full h-1.5 overflow-hidden mb-2">
                <div
                    className={`h-full rounded-full transition-all duration-1000 ${getBgColor(score)}`}
                    style={{ width: `${score}%` }}
                ></div>
            </div>

            {description && (
                <p className="text-[8px] font-bold italic opacity-40 leading-relaxed line-clamp-2">
                    {description}
                </p>
            )}
        </div>
    );
}
