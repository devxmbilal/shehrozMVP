'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { X, Mail, Send, Loader2, Bot, User, Calendar } from 'lucide-react';
import { Candidate } from '@/types';

interface InterviewInviteModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSend: (candidateId: string, email: string, interviewType: 'AI' | 'MANUAL') => void;
    candidate: Candidate | null;
    jobTitle?: string;
    isLoading?: boolean;
}

// Extract email from CV text
const extractEmail = (text: string): string | null => {
    if (!text) return null;
    const emailRegex = /([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9._-]+)/gi;
    const match = text.match(emailRegex);
    return match ? match[0] : null;
};

export default function InterviewInviteModal({
    isOpen,
    onClose,
    onSend,
    candidate,
    jobTitle = 'Position',
    isLoading = false
}: InterviewInviteModalProps) {
    const [email, setEmail] = useState('');
    const [interviewType, setInterviewType] = useState<'AI' | 'MANUAL'>('AI');
    const [scheduledDate, setScheduledDate] = useState('');

    // Initialize email when modal opens
    useEffect(() => {
        if (isOpen && candidate) {
            const existingEmail = (candidate as any).email || '';
            const extractedEmail = extractEmail((candidate as any).cvText || '');
            setEmail(existingEmail || extractedEmail || '');
        }
    }, [isOpen, candidate]);

    const isValidEmail = useMemo(() => {
        return email && email.includes('@') && email.includes('.');
    }, [email]);

    const handleSend = () => {
        if (candidate && isValidEmail) {
            onSend(candidate._id, email, interviewType);
        }
    };

    if (!isOpen || !candidate) return null;

    const candidateName = candidate.name || 'Candidate';

    return (
        <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center animate-fadeIn"
            onClick={onClose}
        >
            <div
                className="relative w-full max-w-lg m-4 p-8 rounded-3xl shadow-2xl"
                style={{ background: 'var(--surface)', border: '1px solid var(--surface-border)' }}
                onClick={e => e.stopPropagation()}
            >
                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-6 right-6 p-2 rounded-xl hover:bg-slate-500/10 transition-all"
                >
                    <X className="w-5 h-5 opacity-40" />
                </button>

                {/* Header */}
                <div className="mb-8">
                    <h2 className="text-2xl font-black mb-2">Send Interview Invite</h2>
                    <p className="text-[10px] font-bold uppercase tracking-widest opacity-40">
                        Invite {candidateName} for {jobTitle}
                    </p>
                </div>

                {/* Interview Type Selection */}
                <div className="mb-6">
                    <label className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-3 block">
                        Interview Type
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                        <button
                            onClick={() => setInterviewType('AI')}
                            className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${interviewType === 'AI'
                                    ? 'border-blue-600 bg-blue-600/10'
                                    : 'border-slate-500/20 hover:border-slate-500/40'
                                }`}
                        >
                            <Bot className={`w-8 h-8 ${interviewType === 'AI' ? 'text-blue-600' : 'opacity-40'}`} />
                            <span className="text-[10px] font-black uppercase tracking-widest">AI Interview</span>
                            <span className="text-[8px] font-bold opacity-40">Automated MCQ + Video</span>
                        </button>
                        <button
                            onClick={() => setInterviewType('MANUAL')}
                            className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${interviewType === 'MANUAL'
                                    ? 'border-emerald-600 bg-emerald-600/10'
                                    : 'border-slate-500/20 hover:border-slate-500/40'
                                }`}
                        >
                            <User className={`w-8 h-8 ${interviewType === 'MANUAL' ? 'text-emerald-600' : 'opacity-40'}`} />
                            <span className="text-[10px] font-black uppercase tracking-widest">Manual</span>
                            <span className="text-[8px] font-bold opacity-40">HR Scheduled Call</span>
                        </button>
                    </div>
                </div>

                {/* Email Input */}
                <div className="mb-6">
                    <label className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-3 block">
                        Candidate Email
                    </label>
                    <div className="relative">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 opacity-30" />
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Enter candidate email"
                            className="input w-full pl-12 py-4 text-base font-bold"
                            style={{ background: 'var(--background)' }}
                        />
                    </div>
                    {!isValidEmail && email && (
                        <p className="text-[10px] text-red-500 font-bold mt-2">Please enter a valid email address</p>
                    )}
                </div>

                {/* Schedule Date (for Manual) */}
                {interviewType === 'MANUAL' && (
                    <div className="mb-6">
                        <label className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-3 block">
                            Suggested Date/Time (Optional)
                        </label>
                        <div className="relative">
                            <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 opacity-30" />
                            <input
                                type="datetime-local"
                                value={scheduledDate}
                                onChange={(e) => setScheduledDate(e.target.value)}
                                className="input w-full pl-12 py-4 text-base font-bold"
                                style={{ background: 'var(--background)' }}
                            />
                        </div>
                    </div>
                )}

                {/* Email Preview */}
                <div className="mb-8 p-4 rounded-2xl bg-slate-500/5 border border-slate-500/10">
                    <div className="text-[9px] font-black uppercase tracking-widest opacity-30 mb-3">Email Preview</div>
                    <div className="space-y-2 text-sm font-medium opacity-70">
                        <p><span className="font-black opacity-50">To:</span> {email || 'candidate@email.com'}</p>
                        <p><span className="font-black opacity-50">Subject:</span> Interview Invitation - {jobTitle}</p>
                        <p className="pt-2 border-t border-slate-500/10 italic text-[12px] leading-relaxed">
                            Dear {candidateName},<br /><br />
                            We are pleased to invite you for {interviewType === 'AI' ? 'an AI-powered assessment' : 'an interview'} for the {jobTitle} position.
                            {interviewType === 'AI'
                                ? ' You will receive a link to complete the automated interview at your convenience.'
                                : scheduledDate
                                    ? ` We would like to schedule this for ${new Date(scheduledDate).toLocaleString()}.`
                                    : ' Our team will reach out to schedule a convenient time.'
                            }
                        </p>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 py-4 rounded-2xl border border-slate-500/20 text-[10px] font-black uppercase tracking-widest hover:bg-slate-500/10 transition-all"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSend}
                        disabled={!isValidEmail || isLoading}
                        className={`flex-1 py-4 rounded-2xl text-white text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all disabled:opacity-50 ${interviewType === 'AI'
                                ? 'bg-blue-600 shadow-lg shadow-blue-600/30 hover:scale-105'
                                : 'bg-emerald-600 shadow-lg shadow-emerald-600/30 hover:scale-105'
                            }`}
                    >
                        {isLoading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <Send className="w-4 h-4" />
                        )}
                        Send Invitation
                    </button>
                </div>
            </div>
        </div>
    );
}
