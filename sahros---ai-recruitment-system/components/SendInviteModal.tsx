
import React, { useState, useEffect, useRef, useMemo } from 'react';
import type { Candidate } from '../types';
import { XIcon } from './icons/XIcon';
import { SendIcon } from './icons/SendIcon';
import { MailIcon } from './icons/MailIcon';
import { SpinnerIcon } from './icons/SpinnerIcon';

const extractEmail = (text: string): string | null => {
  if (!text) return null;
  
  // Robust regex for emails
  const emailRegex = /([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9._-]+)/gi;
  const match = text.match(emailRegex);
  
  return match ? match[0] : null;
};

interface SendInviteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSend: (candidatesWithEmails: { id: string, email: string }[]) => void;
  candidates: Candidate[];
}

export const SendInviteModal: React.FC<SendInviteModalProps> = ({ isOpen, onClose, onSend, candidates }) => {
    const [emails, setEmails] = useState<Record<string, string>>({});
    const [isSending, setIsSending] = useState(false);
    
    // Track if we've initialized the emails for this session to prevent overwriting user edits
    // if the candidates prop updates in the background.
    const isInitializedRef = useRef(false);

    useEffect(() => {
        if (isOpen && !isInitializedRef.current) {
            const initialEmails: Record<string, string> = {};
            candidates.forEach(c => {
                // Priority 1: Use email already saved on the candidate object (from AI evaluation)
                // Priority 2: Extract from CV text using regex fallback
                // Priority 3: Empty string
                const extracted = extractEmail(c.cvText);
                initialEmails[c.id] = c.email || extracted || '';
            });
            setEmails(initialEmails);
            isInitializedRef.current = true;
        } else if (!isOpen) {
            // Reset initialization flag when modal closes
            isInitializedRef.current = false;
        }
    }, [isOpen, candidates]);

    const handleEmailChange = (candidateId: string, value: string) => {
        setEmails(prev => ({ ...prev, [candidateId]: value }));
    };

    const handleSendClick = () => {
        setIsSending(true);
        const candidatesWithEmails = candidates
            .map(c => ({ id: c.id, email: emails[c.id] || '' }))
            .filter(c => c.email && c.email.includes('@'));

        // Simulate network delay for better UX
        setTimeout(() => {
            onSend(candidatesWithEmails);
            setIsSending(false);
        }, 750);
    };

    const hasAtLeastOneValidEmail = useMemo(() => {
        return candidates.some(c => {
            const email = emails[c.id];
            return email && email.includes('@') && email.includes('.');
        });
    }, [emails, candidates]);


    if (!isOpen) {
        return null;
    }

    return (
        <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center animate-fade-in"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-labelledby="invite-modal-title"
        >
            <div
                className="relative bg-white dark:bg-slate-800 w-full max-w-2xl m-4 p-6 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700"
                onClick={e => e.stopPropagation()}
            >
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                    aria-label="Close modal"
                >
                    <XIcon className="w-6 h-6" />
                </button>

                <h2 id="invite-modal-title" className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-2">
                    Send AI Interview Invitations
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
                    Confirm or enter the email addresses for the selected candidates. An invitation link will be sent to them.
                </p>

                <div className="space-y-4 max-h-80 overflow-y-auto pr-2">
                    {candidates.map(candidate => (
                        <div key={candidate.id}>
                            <label htmlFor={`email-${candidate.id}`} className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                {candidate.name || candidate.fileName}
                            </label>
                            <div className="relative">
                                <MailIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                <input
                                    type="email"
                                    id={`email-${candidate.id}`}
                                    value={emails[candidate.id] || ''}
                                    onChange={e => handleEmailChange(candidate.id, e.target.value)}
                                    placeholder="Enter candidate's email"
                                    required
                                    className="w-full bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg p-3 pl-10 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                        </div>
                    ))}
                </div>

                <div className="pt-6 mt-4 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        type="button"
                        className="bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold py-2 px-4 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSendClick}
                        disabled={!hasAtLeastOneValidEmail || isSending}
                        className="w-48 flex items-center justify-center gap-2 bg-blue-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors"
                    >
                        {isSending ? <SpinnerIcon /> : <SendIcon />}
                        {isSending ? 'Sending...' : 'Send Invitations'}
                    </button>
                </div>
            </div>
        </div>
    );
};
