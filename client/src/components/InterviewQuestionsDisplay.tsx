'use client';

import React from 'react';
import {
    HelpCircle,
    Cpu,
    Users,
    MessageSquare,
    Lightbulb,
    ChevronDown,
    ChevronUp
} from 'lucide-react';

interface InterviewQuestionsDisplayProps {
    questions: {
        technical: string[];
        behavioral: string[];
        situational: string[];
        roleSpecific: string[];
    } | string[];
}

export default function InterviewQuestionsDisplay({ questions }: InterviewQuestionsDisplayProps) {
    if (!questions) return null;

    const isArrayFormat = Array.isArray(questions);

    const sections = isArrayFormat
        ? [
            {
                title: 'AI Generated Candidate-Specific Questions',
                icon: <HelpCircle className="w-4 h-4 text-blue-500" />,
                data: questions as string[],
                color: 'blue'
            }
        ]
        : [
            {
                title: 'Technical Assessments',
                icon: <Cpu className="w-4 h-4 text-blue-500" />,
                data: (questions as any).technical,
                color: 'blue'
            },
            {
                title: 'Behavioral (STAR Method)',
                icon: <Users className="w-4 h-4 text-emerald-500" />,
                data: (questions as any).behavioral,
                color: 'emerald'
            },
            {
                title: 'Situational Scenarios',
                icon: <MessageSquare className="w-4 h-4 text-purple-500" />,
                data: (questions as any).situational,
                color: 'purple'
            },
            {
                title: 'Role-Specific Insights',
                icon: <Lightbulb className="w-4 h-4 text-amber-500" />,
                data: (questions as any).roleSpecific,
                color: 'amber'
            }
        ];

    const hasAnyQuestions = sections.some(s => s.data && s.data.length > 0);

    if (!hasAnyQuestions) {
        return (
            <div className="flex flex-col items-center justify-center py-10 text-center opacity-40">
                <HelpCircle className="w-12 h-12 mb-2" />
                <p className="text-xs font-bold uppercase tracking-widest">Questions Pending Analysis</p>
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-fadeIn">
            <h3 className="text-sm font-black uppercase tracking-tight flex items-center gap-2 opacity-60">
                <div className="w-1 h-4 bg-blue-500 rounded-full"></div>
                AI-Suggested Interview Questions
            </h3>

            <div className="grid grid-cols-1 gap-4">
                {sections.map((section, idx) => (
                    section.data && section.data.length > 0 && (
                        <div key={idx} className="rounded-2xl border border-slate-500/10 overflow-hidden" style={{ background: 'var(--surface)' }}>
                            <div className={`p-4 flex items-center gap-3 border-b border-slate-500/5 bg-${section.color}-500/5`}>
                                {section.icon}
                                <h4 className="text-[10px] font-black uppercase tracking-widest opacity-80">{section.title}</h4>
                            </div>
                            <div className="p-4 space-y-3">
                                {section.data.map((q: string, qIdx: number) => (
                                    <div key={qIdx} className="flex gap-3 group">
                                        <div className="flex-shrink-0 w-5 h-5 rounded-full bg-slate-500/5 flex items-center justify-center text-[10px] font-black opacity-30 group-hover:bg-blue-600/10 group-hover:text-blue-600 transition-colors">
                                            {qIdx + 1}
                                        </div>
                                        <p className="text-xs font-medium leading-relaxed opacity-80" style={{ color: 'var(--text)' }}>
                                            {q}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )
                ))}
            </div>

            <div className="p-4 rounded-xl bg-blue-600/5 border border-blue-600/10 flex items-start gap-3">
                <Lightbulb className="w-4 h-4 text-blue-600 mt-0.5" />
                <p className="text-[10px] font-medium text-blue-600/80 leading-relaxed uppercase tracking-wide">
                    These questions are generated based on the JD parameters to help you identify the best fit for this specific role.
                </p>
            </div>
        </div>
    );
}
