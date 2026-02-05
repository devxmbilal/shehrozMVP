'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, User, Save, Loader2, Check, Shield, Building2, Mail } from 'lucide-react';

interface UserData {
    _id: string;
    name: string;
    email: string;
    role: string;
    isActive: boolean;
    company?: {
        _id: string;
        name: string;
    };
}

interface Company {
    _id: string;
    name: string;
}

export default function UserEditPage() {
    const params = useParams();
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [user, setUser] = useState<UserData | null>(null);
    const [companies, setCompanies] = useState<Company[]>([]);
    const [error, setError] = useState('');

    useEffect(() => {
        if (params.id) {
            fetchUser();
            fetchCompanies();
        }
    }, [params.id]);

    const fetchUser = async () => {
        try {
            const token = localStorage.getItem('superAdminToken');
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/super-admin/users/${params.id}`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            if (!res.ok) {
                if (res.status === 401) {
                    router.push('/super-admin');
                    return;
                }
                throw new Error('Failed to load user');
            }

            const data = await res.json();
            setUser(data.user);
        } catch (err: any) {
            setError(err.message || 'Failed to load user');
        } finally {
            setLoading(false);
        }
    };

    const fetchCompanies = async () => {
        try {
            const token = localStorage.getItem('superAdminToken');
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/super-admin/companies?limit=100`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            if (res.ok) {
                const data = await res.json();
                setCompanies(data.companies || []);
            }
        } catch (error) {
            console.error('Failed to fetch companies:', error);
        }
    };

    const handleSave = async () => {
        if (!user) return;
        setSaving(true);
        setError('');

        try {
            const token = localStorage.getItem('superAdminToken');
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/super-admin/users/${params.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    isActive: user.isActive,
                    company: user.company?._id || null
                })
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || 'Failed to save');
            }

            setSaved(true);
            setTimeout(() => {
                router.push('/super-admin/users');
            }, 1500);
        } catch (err: any) {
            setError(err.message || 'Failed to save');
        } finally {
            setSaving(false);
        }
    };

    const updateField = (field: keyof UserData, value: any) => {
        if (!user) return;
        setUser({ ...user, [field]: value });
    };

    const updateCompany = (companyId: string) => {
        if (!user) return;
        if (companyId === '') {
            setUser({ ...user, company: undefined });
        } else {
            const company = companies.find(c => c._id === companyId);
            if (company) {
                setUser({ ...user, company: { _id: company._id, name: company.name } });
            }
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96">
                <Loader2 className="w-8 h-8 animate-spin text-red-600" />
            </div>
        );
    }

    if (error && !user) {
        return (
            <div className="text-center py-20">
                <p className="text-red-500 font-bold">{error}</p>
                <button onClick={() => router.back()} className="mt-4 btn btn-secondary">
                    Go Back
                </button>
            </div>
        );
    }

    if (!user) return null;

    return (
        <div className="animate-fadeIn max-w-2xl mx-auto">
            {/* Toast notification */}
            {saved && (
                <div className="fixed top-6 right-6 z-50 animate-in slide-in-from-top fade-in duration-300 p-4 px-6 bg-green-600 text-white rounded-xl shadow-2xl flex items-center gap-3">
                    <Check className="w-5 h-5" />
                    <p className="font-bold text-sm">User updated successfully! Redirecting...</p>
                </div>
            )}

            {/* Header */}
            <div className="flex items-center gap-4 mb-8">
                <button
                    onClick={() => router.push('/super-admin/users')}
                    className="p-3 rounded-xl bg-slate-500/10 hover:bg-slate-500/20 transition-colors"
                >
                    <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                    <h1 className="text-4xl font-black uppercase tracking-tighter" style={{ color: 'var(--text)' }}>
                        Edit <span className="text-red-600">User</span>
                    </h1>
                    <p className="opacity-40 mt-1 font-black uppercase text-[10px] tracking-[0.3em]">{user.name}</p>
                </div>
            </div>

            {error && (
                <div className="mb-6 p-4 bg-red-600/10 border border-red-600/30 rounded-xl">
                    <p className="text-red-600 font-bold text-sm">{error}</p>
                </div>
            )}

            <div className="space-y-8">
                {/* User Info */}
                <div className="card shadow-2xl p-8 border-none bg-slate-500/[0.02]">
                    <div className="flex items-center gap-4 mb-8">
                        <div className="w-12 h-12 rounded-xl bg-red-600/10 flex items-center justify-center text-red-600">
                            <User className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-lg font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>User Info</h2>
                            <p className="text-[9px] font-black uppercase tracking-widest opacity-30">Basic details</p>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Full Name</label>
                            <input
                                type="text"
                                value={user.name}
                                onChange={(e) => updateField('name', e.target.value)}
                                className="input"
                            />
                        </div>

                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Email</label>
                            <div className="relative">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 opacity-30" />
                                <input
                                    type="email"
                                    value={user.email}
                                    onChange={(e) => updateField('email', e.target.value)}
                                    className="input pl-12"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                            <div>
                                <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Role</label>
                                <div className="relative">
                                    <Shield className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 opacity-30" />
                                    <select
                                        value={user.role}
                                        onChange={(e) => updateField('role', e.target.value)}
                                        className="input pl-12"
                                    >
                                        <option value="HR">HR</option>
                                        <option value="ADMIN">Admin</option>
                                        <option value="SUPER_ADMIN">Super Admin</option>
                                        <option value="CANDIDATE">Candidate</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Company</label>
                                <div className="relative">
                                    <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 opacity-30" />
                                    <select
                                        value={user.company?._id || ''}
                                        onChange={(e) => updateCompany(e.target.value)}
                                        className="input pl-12"
                                    >
                                        <option value="">No Company</option>
                                        {companies.map(c => (
                                            <option key={c._id} value={c._id}>{c.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center pt-2">
                            <label className="flex items-center gap-3 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={user.isActive}
                                    onChange={(e) => updateField('isActive', e.target.checked)}
                                    className="w-5 h-5 rounded accent-red-600"
                                />
                                <span className="text-sm font-bold">User Active</span>
                            </label>
                        </div>
                    </div>
                </div>

                {/* Save Button */}
                <div className="flex justify-end gap-4">
                    <button
                        onClick={() => router.push('/super-admin/users')}
                        className="p-4 px-8 rounded-xl bg-slate-500/10 font-black uppercase text-[10px] tracking-widest hover:bg-slate-500/20 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="p-4 px-10 rounded-xl bg-red-600 text-white font-black uppercase text-[10px] tracking-widest shadow-xl shadow-red-600/20 hover:scale-105 transition-transform flex items-center gap-3 disabled:opacity-50"
                    >
                        {saving ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                Saving...
                            </>
                        ) : (
                            <>
                                <Save className="w-4 h-4" />
                                Save Changes
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}
