'use client';

import React, { useState } from 'react';
import {
    Edit3,
    Save,
    X,
    Download,
    Copy,
    CheckCircle2,
    Briefcase,
} from 'lucide-react';

interface JobDescriptionDisplayProps {
    jobDescription: string;
    formData?: any;
    onDownload?: () => void;
    onUpdate?: (newDescription: string) => void;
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

    // Format the JD text with proper styling for sections
    const formatJDText = (text: string): React.ReactNode[] => {
        if (!text) return [];

        const lines = text.split('\n');
        const elements: React.ReactNode[] = [];

        lines.forEach((line, index) => {
            const trimmedLine = line.trim();

            // Skip empty lines but add spacing
            if (!trimmedLine) {
                elements.push(<div key={index} className="h-3" />);
                return;
            }

            // Section headers (all caps followed by colon)
            if (/^[A-Z][A-Z\s&]+:$/.test(trimmedLine) || /^[A-Z][A-Z\s&]+:/.test(trimmedLine) && !trimmedLine.includes('•')) {
                const headerMatch = trimmedLine.match(/^([A-Z][A-Z\s&]+)(:.*)?$/);
                if (headerMatch && trimmedLine === trimmedLine.toUpperCase().replace(/[^A-Z\s&:]/g, trimmedLine)) {
                    elements.push(
                        <div key={index} className="mt-6 mb-3">
                            <h3 className="text-sm font-black uppercase tracking-wider text-blue-600 dark:text-blue-400 border-b border-blue-200 dark:border-blue-800 pb-2">
                                {trimmedLine.replace(':', '')}
                            </h3>
                        </div>
                    );
                    return;
                }
            }

            // Header info lines (Job Title:, Location:, etc.)
            if (/^(Job Title|Job Location|Function|Employment Type|Line Manager|Job Grade|Position ID):/i.test(trimmedLine)) {
                const [label, ...valueParts] = trimmedLine.split(':');
                const value = valueParts.join(':').trim();
                elements.push(
                    <div key={index} className="flex items-start gap-4 py-1 font-mono text-sm">
                        <span className="font-bold text-slate-600 dark:text-slate-400 w-40 flex-shrink-0">{label}:</span>
                        <span className="font-semibold" style={{ color: 'var(--text)' }}>{value}</span>
                    </div>
                );
                return;
            }

            // Bullet points
            if (trimmedLine.startsWith('•') || trimmedLine.startsWith('-') || trimmedLine.startsWith('*')) {
                const content = trimmedLine.replace(/^[•\-\*]\s*/, '').trim();

                // KPI bullets with colon
                if (content.includes(':')) {
                    const [kpiLabel, ...kpiValueParts] = content.split(':');
                    const kpiValue = kpiValueParts.join(':').trim();
                    elements.push(
                        <div key={index} className="flex items-start gap-3 py-1.5 pl-4">
                            <span className="text-blue-500 mt-1.5">•</span>
                            <div className="flex-1">
                                <span className="font-bold" style={{ color: 'var(--text)' }}>{kpiLabel}:</span>
                                <span className="font-medium ml-1 opacity-80" style={{ color: 'var(--text)' }}>{kpiValue}</span>
                            </div>
                        </div>
                    );
                } else {
                    elements.push(
                        <div key={index} className="flex items-start gap-3 py-1.5 pl-4">
                            <span className="text-blue-500 mt-1.5">•</span>
                            <span className="font-medium leading-relaxed opacity-90" style={{ color: 'var(--text)' }}>{content}</span>
                        </div>
                    );
                }
                return;
            }

            // Role relationships (Internal/External lines)
            if (trimmedLine.startsWith('Internal:') || trimmedLine.startsWith('External:')) {
                const [relLabel, ...relValueParts] = trimmedLine.split(':');
                const relValue = relValueParts.join(':').trim();
                elements.push(
                    <div key={index} className="flex items-start gap-3 py-1.5 pl-4">
                        <span className="text-purple-500 mt-1.5">•</span>
                        <div>
                            <span className="font-bold text-purple-600 dark:text-purple-400">{relLabel}:</span>
                            <span className="font-medium ml-2 opacity-80" style={{ color: 'var(--text)' }}>{relValue}</span>
                        </div>
                    </div>
                );
                return;
            }

            // Section headers (UPPERCASE without colon or with content after)
            if (trimmedLine === trimmedLine.toUpperCase() && trimmedLine.length > 5 && !trimmedLine.includes(':')) {
                elements.push(
                    <div key={index} className="mt-6 mb-3">
                        <h3 className="text-sm font-black uppercase tracking-wider text-blue-600 dark:text-blue-400 border-b border-blue-200 dark:border-blue-800 pb-2">
                            {trimmedLine}
                        </h3>
                    </div>
                );
                return;
            }

            // Regular text
            elements.push(
                <p key={index} className="font-medium leading-relaxed opacity-90 py-1" style={{ color: 'var(--text)' }}>
                    {trimmedLine}
                </p>
            );
        });

        return elements;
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
                    className="w-full min-h-[500px] max-h-[600px] rounded-2xl p-6 text-sm leading-relaxed font-medium border-2 border-blue-500 ring-4 ring-blue-500/10 resize-none font-mono overflow-y-auto"
                    style={{ color: 'var(--text)', background: 'var(--surface)' }}
                />
            </div>
        );
    }

    if (!jobDescription) {
        return (
            <div className="relative group">
                <div className="w-full min-h-[250px] rounded-2xl p-6 flex flex-col items-center justify-center shadow-inner bg-slate-500/5 border border-transparent">
                    <Briefcase className="w-12 h-12 mb-2 opacity-20" />
                    <p className="text-[10px] font-black uppercase tracking-widest opacity-20">Awaiting JD Generation</p>
                    <p className="text-xs opacity-40 mt-2">Fill in the form and click Generate to create a Job Description</p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-4 animate-fadeIn">
            {/* Header */}
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-black uppercase tracking-tight flex items-center gap-2 opacity-60">
                    <div className="w-1 h-4 bg-emerald-500 rounded-full"></div>
                    Generated Job Description
                </h3>

                {/* Action Buttons */}
                <div className="flex gap-2">
                    <button
                        onClick={handleCopy}
                        className="p-2.5 rounded-xl bg-slate-500/10 hover:bg-slate-500/20 transition-all group"
                        title="Copy to clipboard"
                    >
                        {copied ? (
                            <CheckCircle2 className="w-4 h-4 text-green-600" />
                        ) : (
                            <Copy className="w-4 h-4 opacity-60 group-hover:opacity-100" />
                        )}
                    </button>
                    {onDownload && (
                        <button
                            onClick={onDownload}
                            className="p-2.5 rounded-xl bg-slate-500/10 hover:bg-slate-500/20 transition-all group"
                            title="Download as .doc"
                        >
                            <Download className="w-4 h-4 opacity-60 group-hover:opacity-100" />
                        </button>
                    )}
                    <button
                        onClick={() => setIsEditing(true)}
                        className="p-2.5 rounded-xl bg-blue-600/10 hover:bg-blue-600/20 border border-blue-600/20 transition-all group"
                        title="Edit document"
                    >
                        <Edit3 className="w-4 h-4 text-blue-600" />
                    </button>
                </div>
            </div>

            {/* JD Content - Professional Formatted Display with Scroll */}
            <div
                className="rounded-2xl border border-slate-500/10 p-8 shadow-lg max-h-[600px] overflow-y-auto"
                style={{ background: 'var(--surface)' }}
            >
                <div className="max-w-none">
                    {formatJDText(jobDescription)}
                </div>
            </div>

            {/* Footer Info */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-500/5 border border-slate-500/10">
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
