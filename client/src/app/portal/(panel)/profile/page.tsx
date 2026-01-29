'use client';

import { useEffect, useState } from 'react';
import { User, Mail, Phone, Linkedin, FileText, Save, Check } from 'lucide-react';

interface UserProfile {
    _id: string;
    name: string;
    email: string;
    phone?: string;
    linkedinUrl?: string;
    resumeUrl?: string;
}

export default function CandidateProfilePage() {
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState('');
    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        linkedinUrl: '',
        resumeUrl: '',
    });

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const token = localStorage.getItem('candidateToken');
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/candidate/profile`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                const data = await res.json();
                setProfile(data.user);
                setFormData({
                    name: data.user?.name || '',
                    phone: data.user?.phone || '',
                    linkedinUrl: data.user?.linkedinUrl || '',
                    resumeUrl: data.user?.resumeUrl || '',
                });
            } catch (error) {
                console.error('Failed to fetch profile:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, []);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setError('');
        setSaved(false);

        try {
            const token = localStorage.getItem('candidateToken');
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/candidate/profile`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(formData),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to update profile');
            }

            setProfile(data.user);

            // Update local storage
            const userData = localStorage.getItem('candidateUser');
            if (userData) {
                const parsed = JSON.parse(userData);
                parsed.name = formData.name;
                localStorage.setItem('candidateUser', JSON.stringify(parsed));
            }

            setSaved(true);
            setTimeout(() => setSaved(false), 3000);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="animate-fadeIn max-w-2xl mx-auto">
            {/* Header */}
            <div className="mb-12">
                <h1 className="text-5xl font-black uppercase tracking-tighter" style={{ color: 'var(--text)' }}>
                    My <span className="text-blue-600">Profile</span>
                </h1>
                <p className="opacity-40 mt-2 font-black uppercase text-[10px] tracking-[0.3em]">Manage your personal information</p>
            </div>

            {error && (
                <div className="mb-8 p-5 bg-red-600/10 border border-red-600/30 rounded-xl">
                    <p className="text-red-600 font-bold text-sm">{error}</p>
                </div>
            )}

            {saved && (
                <div className="mb-8 p-5 bg-green-600/10 border border-green-600/30 rounded-xl flex items-center gap-3">
                    <Check className="w-5 h-5 text-green-600" />
                    <p className="text-green-600 font-bold text-sm">Profile updated successfully!</p>
                </div>
            )}

            <form onSubmit={handleSave} className="space-y-8">
                {/* Basic Info */}
                <div className="card shadow-2xl p-10 border-none bg-slate-500/[0.02]">
                    <div className="flex items-center gap-4 mb-10">
                        <div className="w-12 h-12 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-600">
                            <User className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-lg font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>Personal Information</h2>
                            <p className="text-[9px] font-black uppercase tracking-widest opacity-30">Basic details</p>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Full Name *</label>
                            <input
                                type="text"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                className="input"
                                placeholder="John Doe"
                                required
                            />
                        </div>

                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Email Address</label>
                            <div className="relative">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 opacity-40" />
                                <input
                                    type="email"
                                    value={profile?.email || ''}
                                    className="input pl-12 opacity-60 cursor-not-allowed"
                                    disabled
                                />
                            </div>
                            <p className="text-[9px] font-bold opacity-30 mt-2">Email cannot be changed</p>
                        </div>

                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Phone Number</label>
                            <div className="relative">
                                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 opacity-40" />
                                <input
                                    type="tel"
                                    value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    className="input pl-12"
                                    placeholder="+1 234 567 8900"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Professional Info */}
                <div className="card shadow-2xl p-10 border-none bg-slate-500/[0.02]">
                    <div className="flex items-center gap-4 mb-10">
                        <div className="w-12 h-12 rounded-xl bg-purple-600/10 flex items-center justify-center text-purple-600">
                            <FileText className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-lg font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>Professional Details</h2>
                            <p className="text-[9px] font-black uppercase tracking-widest opacity-30">Career information</p>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">LinkedIn Profile</label>
                            <div className="relative">
                                <Linkedin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 opacity-40" />
                                <input
                                    type="url"
                                    value={formData.linkedinUrl}
                                    onChange={(e) => setFormData({ ...formData, linkedinUrl: e.target.value })}
                                    className="input pl-12"
                                    placeholder="https://linkedin.com/in/yourprofile"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Resume URL</label>
                            <div className="relative">
                                <FileText className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 opacity-40" />
                                <input
                                    type="url"
                                    value={formData.resumeUrl}
                                    onChange={(e) => setFormData({ ...formData, resumeUrl: e.target.value })}
                                    className="input pl-12"
                                    placeholder="https://drive.google.com/your-resume.pdf"
                                />
                            </div>
                            <p className="text-[9px] font-bold opacity-30 mt-2">
                                Upload your resume to Google Drive, Dropbox, or any file sharing service and paste the link here
                            </p>
                        </div>
                    </div>
                </div>

                {/* Submit */}
                <div className="flex justify-end">
                    <button
                        type="submit"
                        disabled={saving}
                        className="p-4 px-10 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-black uppercase text-[10px] tracking-widest shadow-xl shadow-blue-600/20 hover:scale-105 transition-transform disabled:opacity-50 flex items-center gap-3"
                    >
                        {saving ? 'Saving...' : (
                            <>
                                <Save className="w-4 h-4" />
                                Save Changes
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
}
