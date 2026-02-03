import React, { useState } from 'react';
import {
    Edit3,
    Save,
    X,
    Download,
    Copy,
    CheckCircle2,
    Briefcase,
    Target,
    CheckSquare,
    Gift,
    MapPin,
    Building2,
    Users,
    Clock
} from 'lucide-react';

interface JobDescriptionDisplayProps {
    jobDescription: string;
    formData?: any;
    onDownload?: () => void;
    onUpdate?: (newDescription: string) => void;
}

interface ParsedSection {
    title: string;
    icon: React.ElementType;
    color: string;
    bgColor: string;
    content: string[];
}

export default function JobDescriptionDisplay({
    jobDescription,
    formData,
    onDownload,
    onUpdate
}: JobDescriptionDisplayProps) {
    const [isEditing, setIsEditing] = useState(false);
    const [editableText, setEditableText] = useState(jobDescription);
    const [copied, setCopied] = useState(false);

    // Parse job description into sections
    const parseSections = (text: string): ParsedSection[] => {
        if (!text) return [];

        const sections: ParsedSection[] = [];
        const lines = text.split('\n').filter(line => line.trim());

        // Header info
        const headerLines = lines.slice(0, 6).filter(l => l.includes(':'));
        if (headerLines.length > 0) {
            sections.push({
                title: 'Job Overview',
                icon: Briefcase,
                color: 'text-blue-600',
                bgColor: 'bg-blue-50 dark:bg-blue-950/30',
                content: headerLines
            });
        }

        // Responsibilities
        const respIndex = text.toLowerCase().indexOf('duties and responsibilities') ||
            text.toLowerCase().indexOf('responsibilities') ||
            text.toLowerCase().indexOf('key impact');
        if (respIndex > -1) {
            const respSection = text.substring(respIndex).split('\n\n')[0];
            const respBullets = respSection.split('\n').filter(l => l.trim().startsWith('•') || l.trim().startsWith('-') || l.trim().startsWith('*')).slice(0, 8);
            if (respBullets.length > 0) {
                sections.push({
                    title: 'Responsibilities',
                    icon: Target,
                    color: 'text-emerald-600',
                    bgColor: 'bg-emerald-50 dark:bg-emerald-950/30',
                    content: respBullets.map(b => b.replace(/^[•\-\*]\s*/, '').trim())
                });
            }
        }

        // Requirements/Knowledge/Skills
        const reqIndex = text.toLowerCase().indexOf('knowledge and experience') ||
            text.toLowerCase().indexOf('requirements') ||
            text.toLowerCase().indexOf('what you bring');
        if (reqIndex > -1) {
            const reqSection = text.substring(reqIndex).split('\n\n')[0];
            const reqBullets = reqSection.split('\n').filter(l => l.trim().startsWith('•') || l.trim().startsWith('-') || l.trim().startsWith('*')).slice(0, 6);
            if (reqBullets.length > 0) {
                sections.push({
                    title: 'Requirements',
                    icon: CheckSquare,
                    color: 'text-purple-600',
                    bgColor: 'bg-purple-50 dark:bg-purple-950/30',
                    content: reqBullets.map(b => b.replace(/^[•\-\*]\s*/, '').trim())
                });
            }
        }

        // Benefits/What We Offer
        const benefitsIndex = text.toLowerCase().indexOf('what we offer') ||
            text.toLowerCase().indexOf('benefits');
        if (benefitsIndex > -1) {
            const benefitsSection = text.substring(benefitsIndex).split('\n\n')[0];
            const benefitsBullets = benefitsSection.split('\n').filter(l => l.trim().startsWith('•') || l.trim().startsWith('-') || l.trim().startsWith('*')).slice(0, 5);
            if (benefitsBullets.length > 0) {
                sections.push({
                    title: 'What We Offer',
                    icon: Gift,
                    color: 'text-orange-600',
                    bgColor: 'bg-orange-50 dark:bg-orange-950/30',
                    content: benefitsBullets.map(b => b.replace(/^[•\-\*]\s*/, '').trim())
                });
            }
        }

        return sections;
    };

    const sections = parseSections(editableText || jobDescription);

    const handleSave = () => {
        if (onUpdate) {
            onUpdate(editableText);
        }
        setIsEditing(false);
    };

    const handleCopy = async () => {
        await navigator.clipboard.writeText(jobDescription);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    if (isEditing) {
        return (
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black uppercase tracking-tight flex items-center gap-2 opacity-60">
                        <Edit3 className="w-4 h-4" />
                        Editing Document
                    </h3>
                    <div className="flex gap-2">
                        <button
                            onClick={() => {
                                setEditableText(jobDescription);
                                setIsEditing(false);
                            }}
                            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-500/10 text-slate-600 dark:text-slate-400 text-[10px] font-black uppercase tracking-widest hover:bg-slate-500/20 transition-all"
                        >
                            <X className="w-4 h-4" />
                            Cancel
                        </button>
                        <button
                            onClick={handleSave}
                            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/30"
                        >
                            <Save className="w-4 h-4" />
                            Save Changes
                        </button>
                    </div>
                </div>
                <textarea
                    value={editableText}
                    onChange={(e) => setEditableText(e.target.value)}
                    className="w-full min-h-[400px] rounded-2xl p-6 text-sm leading-relaxed font-medium bg-white dark:bg-slate-900 border-2 border-blue-500 ring-4 ring-blue-500/10 resize-none"
                    style={{
                        fontFamily: formData?.usageType === 'External Job Posting' ? 'inherit' : "'Courier New', Courier, monospace",
                        color: 'var(--text)'
                    }}
                />
            </div>
        );
    }

    if (!jobDescription || sections.length === 0) {
        return (
            <div className="relative group">
                <textarea
                    value={jobDescription}
                    readOnly
                    placeholder="Intelligence output will materialize here after parameters are finalized..."
                    className="w-full min-h-[250px] rounded-2xl p-6 text-sm leading-relaxed font-medium transition-all resize-none shadow-inner bg-slate-500/5 border border-transparent"
                    style={{ color: 'var(--text)' }}
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none opacity-20">
                    <Briefcase className="w-12 h-12 mb-2" />
                    <p className="text-[10px] font-black uppercase tracking-widest">Awaiting Simulation</p>
                </div>
            </div>
        );
    }

    // Extract job title and location from the first section
    const jobTitleLine = sections[0]?.content.find(l => l.toLowerCase().includes('job title') || l.toLowerCase().includes('title'));
    const jobTitle = jobTitleLine ? jobTitleLine.split(':')[1]?.trim() : formData?.role || 'Position';
    const locationLine = sections[0]?.content.find(l => l.toLowerCase().includes('location') || l.toLowerCase().includes('job location'));
    const location = locationLine ? locationLine.split(':')[1]?.trim() : formData?.location || 'TBD';

    return (
        <div className="space-y-6 animate-fadeIn">
            {/* Header Section */}
            <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                    <h3 className="text-sm font-black uppercase tracking-tight flex items-center gap-2 opacity-60 mb-4">
                        <div className="w-1 h-4 bg-emerald-500 rounded-full"></div>
                        Generated Job Description
                    </h3>
                    <div className="p-6 rounded-2xl bg-gradient-to-br from-blue-600/10 via-indigo-600/10 to-purple-600/10 border border-blue-500/20">
                        <h1 className="text-2xl font-black uppercase tracking-tight mb-3" style={{ color: 'var(--text)' }}>
                            {jobTitle}
                        </h1>
                        <div className="flex flex-wrap items-center gap-4 text-sm font-bold opacity-70">
                            {location && (
                                <div className="flex items-center gap-2">
                                    <MapPin className="w-4 h-4 text-blue-600" />
                                    {location}
                                </div>
                            )}
                            {formData?.employmentType && (
                                <div className="flex items-center gap-2">
                                    <Clock className="w-4 h-4 text-emerald-600" />
                                    {formData.employmentType}
                                </div>
                            )}
                            {formData?.orgStructure && (
                                <div className="flex items-center gap-2">
                                    <Building2 className="w-4 h-4 text-purple-600" />
                                    {formData.orgStructure}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                    <button
                        onClick={handleCopy}
                        className="p-3 rounded-xl bg-slate-500/10 hover:bg-slate-500/20 transition-all group"
                        title="Copy to clipboard"
                    >
                        {copied ? (
                            <CheckCircle2 className="w-5 h-5 text-green-600" />
                        ) : (
                            <Copy className="w-5 h-5 opacity-60 group-hover:opacity-100" />
                        )}
                    </button>
                    {onDownload && (
                        <button
                            onClick={onDownload}
                            className="p-3 rounded-xl bg-slate-500/10 hover:bg-slate-500/20 transition-all group"
                            title="Download as .doc"
                        >
                            <Download className="w-5 h-5 opacity-60 group-hover:opacity-100" />
                        </button>
                    )}
                    <button
                        onClick={() => setIsEditing(true)}
                        className="p-3 rounded-xl bg-blue-600/10 hover:bg-blue-600/20 border border-blue-600/20 transition-all group"
                        title="Edit document"
                    >
                        <Edit3 className="w-5 h-5 text-blue-600" />
                    </button>
                </div>
            </div>

            {/* Sections Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {sections.slice(1).map((section, index) => {
                    const Icon = section.icon;
                    return (
                        <div
                            key={index}
                            className={`p-6 rounded-2xl border border-slate-500/10 ${section.bgColor} backdrop-blur-sm transition-all hover:shadow-lg hover:scale-[1.02]`}
                        >
                            <div className="flex items-center gap-3 mb-4">
                                <div className={`p-2 rounded-xl bg-white/50 dark:bg-slate-900/50 ${section.color}`}>
                                    <Icon className="w-5 h-5" />
                                </div>
                                <h3 className={`text-sm font-black uppercase tracking-tight ${section.color}`}>
                                    {section.title}
                                </h3>
                            </div>
                            <ul className="space-y-3">
                                {section.content.map((item, i) => (
                                    <li key={i} className="flex items-start gap-3 text-sm font-medium leading-relaxed opacity-80">
                                        <div className={`w-1.5 h-1.5 rounded-full ${section.color.replace('text-', 'bg-')} mt-2 flex-shrink-0`}></div>
                                        <span className="flex-1">{item}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    );
                })}
            </div>

            {/* Footer Info */}
            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-500/5 border border-slate-500/10">
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                    <span className="text-[10px] font-black uppercase tracking-widest opacity-40">Ready for Deployment</span>
                </div>
                <span className="text-[10px] font-bold opacity-30 italic">
                    {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </span>
            </div>
        </div>
    );
}
