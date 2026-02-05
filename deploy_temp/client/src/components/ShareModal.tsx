'use client';

import { useState } from 'react';
import { X, Send, Loader2 } from 'lucide-react';
import { emailApi } from '@/lib/api';

interface ShareModalProps {
    isOpen: boolean;
    onClose: () => void;
    jobId: string;
    jobTitle: string;
}

export default function ShareModal({ isOpen, onClose, jobId, jobTitle }: ShareModalProps) {
    const [emails, setEmails] = useState('');
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        const recipients = emails.split(',').map(e => e.trim()).filter(e => e);

        if (recipients.length === 0) {
            setError('Please enter at least one email address');
            setLoading(false);
            return;
        }

        try {
            await emailApi.sendJD({ jobId, recipients, message });
            setSuccess(true);
            setTimeout(() => {
                onClose();
                setSuccess(false);
                setEmails('');
                setMessage('');
            }, 2000);
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to send email');
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 animate-fadeIn">
            <div className="bg-slate-800 rounded-xl p-6 w-full max-w-md shadow-2xl border border-slate-700">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-semibold text-white">Share Job via Email</h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-white">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {success ? (
                    <div className="text-center py-8">
                        <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Send className="w-8 h-8 text-green-400" />
                        </div>
                        <p className="text-green-400 font-semibold">Email sent successfully!</p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="input-label">Job Title</label>
                            <input
                                type="text"
                                value={jobTitle}
                                disabled
                                className="input bg-slate-700/50 text-slate-400"
                            />
                        </div>

                        <div>
                            <label className="input-label">Recipient Emails *</label>
                            <input
                                type="text"
                                value={emails}
                                onChange={(e) => setEmails(e.target.value)}
                                placeholder="email@example.com, another@example.com"
                                className="input"
                                required
                            />
                            <p className="text-xs text-slate-500 mt-1">Separate multiple emails with commas</p>
                        </div>

                        <div>
                            <label className="input-label">Message (Optional)</label>
                            <textarea
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                placeholder="Add a personal note..."
                                rows={3}
                                className="input resize-none"
                            />
                        </div>

                        {error && (
                            <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-2 rounded-lg text-sm">
                                {error}
                            </div>
                        )}

                        <div className="flex gap-3 pt-2">
                            <button type="button" onClick={onClose} className="btn btn-ghost flex-1">
                                Cancel
                            </button>
                            <button type="submit" disabled={loading} className="btn btn-primary flex-1 flex items-center justify-center gap-2">
                                {loading ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        Sending...
                                    </>
                                ) : (
                                    <>
                                        <Send className="w-4 h-4" />
                                        Send Email
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
