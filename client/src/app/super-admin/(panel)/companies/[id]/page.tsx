'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Building2, Save, Loader2, Check, Users, Briefcase, FileText, Calendar, Shield } from 'lucide-react';
import { API_URL } from '@/lib/api';

interface Company {
    _id: string;
    name: string;
    email: string;
    phone?: string;
    subscriptionPlan: string;
    subscriptionType: string;
    subscriptionEndDate: string;
    maxJobs: number;
    maxRecruiters: number;
    maxCandidatesPerMonth: number;
    isActive: boolean;
    stats?: {
        recruiters: number;
        jobs: number;
        candidates: number;
    };
}

interface PlanConfig {
    name: string;
    key: string;
    price?: number;
    maxJobs: number;
    maxRecruiters: number;
    maxCandidatesPerMonth: number;
    durationDays: number;
    isActive?: boolean;
}

export default function CompanyEditPage() {
    const params = useParams();
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [company, setCompany] = useState<Company | null>(null);
    const [error, setError] = useState('');
    const [planConfigs, setPlanConfigs] = useState<PlanConfig[]>([]);

    useEffect(() => {
        if (params.id) {
            fetchCompany();
            fetchPlanConfigs();
        }
    }, [params.id]);

    const fetchCompany = async () => {
        try {
            const token = localStorage.getItem('superAdminToken');
            const res = await fetch(`${API_URL}/super-admin/companies/${params.id}`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            if (!res.ok) {
                if (res.status === 401) {
                    router.push('/super-admin');
                    return;
                }
                throw new Error('Failed to load company');
            }

            const data = await res.json();
            setCompany(data.company);
        } catch (err: any) {
            setError(err.message || 'Failed to load company');
        } finally {
            setLoading(false);
        }
    };

    const fetchPlanConfigs = async () => {
        try {
            const token = localStorage.getItem('superAdminToken');
            const res = await fetch(`${API_URL}/super-admin/system-config`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            if (res.ok) {
                const data = await res.json();
                setPlanConfigs(data.config?.subscriptionPlans || []);
            }
        } catch (err) {
            console.error('Failed to fetch plan configs:', err);
        }
    };

    const handleSave = async () => {
        if (!company) return;
        setSaving(true);
        setError('');

        try {
            const token = localStorage.getItem('superAdminToken');
            const res = await fetch(`${API_URL}/super-admin/companies/${params.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    name: company.name,
                    email: company.email,
                    phone: company.phone,
                    subscriptionPlan: company.subscriptionPlan,
                    subscriptionType: company.subscriptionType,
                    subscriptionEndDate: company.subscriptionEndDate,
                    maxJobs: company.maxJobs,
                    maxRecruiters: company.maxRecruiters,
                    maxCandidatesPerMonth: company.maxCandidatesPerMonth,
                    isActive: company.isActive
                })
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || 'Failed to save');
            }

            setSaved(true);
            // Redirect after showing success message
            setTimeout(() => {
                router.push('/super-admin/companies');
            }, 1500);
        } catch (err: any) {
            setError(err.message || 'Failed to save');
        } finally {
            setSaving(false);
        }
    };

    const updateField = (field: keyof Company, value: any) => {
        if (!company) return;
        setCompany({ ...company, [field]: value });
    };

    const handlePlanChange = (planKey: string) => {
        if (!company) return;
        const plan = planConfigs.find(p => p.key === planKey);
        if (!plan) {
            setCompany({ ...company, subscriptionPlan: planKey });
            return;
        }

        const newEndDate = new Date();
        newEndDate.setDate(newEndDate.getDate() + (plan.durationDays || 0));

        setCompany({
            ...company,
            subscriptionPlan: planKey,
            maxJobs: plan.maxJobs,
            maxRecruiters: plan.maxRecruiters,
            maxCandidatesPerMonth: plan.maxCandidatesPerMonth,
            subscriptionEndDate: newEndDate.toISOString(),
        });
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96">
                <Loader2 className="w-8 h-8 animate-spin text-red-600" />
            </div>
        );
    }

    if (error && !company) {
        return (
            <div className="text-center py-20">
                <p className="text-red-500 font-bold">{error}</p>
                <button onClick={() => router.back()} className="mt-4 btn btn-secondary">
                    Go Back
                </button>
            </div>
        );
    }

    if (!company) return null;

    return (
        <div className="animate-fadeIn max-w-4xl mx-auto">
            {/* Header */}
            <div className="flex items-center gap-4 mb-8">
                <button
                    onClick={() => router.push('/super-admin/companies')}
                    className="p-3 rounded-xl bg-slate-500/10 hover:bg-slate-500/20 transition-colors"
                >
                    <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                    <h1 className="text-4xl font-black uppercase tracking-tighter" style={{ color: 'var(--text)' }}>
                        Edit <span className="text-red-600">Company</span>
                    </h1>
                    <p className="opacity-40 mt-1 font-black uppercase text-[10px] tracking-[0.3em]">{company.name}</p>
                </div>
            </div>

            {/* Toast notification */}
            {saved && (
                <div className="fixed top-6 right-6 z-50 animate-in slide-in-from-top fade-in duration-300 p-4 px-6 bg-green-600 text-white rounded-xl shadow-2xl flex items-center gap-3">
                    <Check className="w-5 h-5" />
                    <p className="font-bold text-sm">Company updated successfully! Redirecting...</p>
                </div>
            )}

            {error && (
                <div className="mb-6 p-4 bg-red-600/10 border border-red-600/30 rounded-xl">
                    <p className="text-red-600 font-bold text-sm">{error}</p>
                </div>
            )}

            {/* Stats */}
            {company.stats && (
                <div className="grid grid-cols-3 gap-4 mb-8">
                    <div className="card p-6 text-center">
                        <Users className="w-6 h-6 text-blue-600 mx-auto mb-2" />
                        <p className="text-2xl font-black">{company.stats.recruiters}</p>
                        <p className="text-[10px] font-bold opacity-40 uppercase">Recruiters</p>
                    </div>
                    <div className="card p-6 text-center">
                        <Briefcase className="w-6 h-6 text-purple-600 mx-auto mb-2" />
                        <p className="text-2xl font-black">{company.stats.jobs}</p>
                        <p className="text-[10px] font-bold opacity-40 uppercase">Jobs</p>
                    </div>
                    <div className="card p-6 text-center">
                        <FileText className="w-6 h-6 text-indigo-600 mx-auto mb-2" />
                        <p className="text-2xl font-black">{company.stats.candidates}</p>
                        <p className="text-[10px] font-bold opacity-40 uppercase">Candidates</p>
                    </div>
                </div>
            )}

            <div className="space-y-8">
                {/* Basic Info */}
                <div className="card shadow-2xl p-8 border-none bg-slate-500/[0.02]">
                    <div className="flex items-center gap-4 mb-8">
                        <div className="w-12 h-12 rounded-xl bg-red-600/10 flex items-center justify-center text-red-600">
                            <Building2 className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-lg font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>Company Info</h2>
                            <p className="text-[9px] font-black uppercase tracking-widest opacity-30">Basic details</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Company Name</label>
                            <input
                                type="text"
                                value={company.name}
                                onChange={(e) => updateField('name', e.target.value)}
                                className="input"
                            />
                        </div>
                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Email</label>
                            <input
                                type="email"
                                value={company.email || ''}
                                onChange={(e) => updateField('email', e.target.value)}
                                className="input"
                            />
                        </div>
                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Phone</label>
                            <input
                                type="text"
                                value={company.phone || ''}
                                onChange={(e) => updateField('phone', e.target.value)}
                                className="input"
                            />
                        </div>
                        <div className="flex items-end">
                            <label className="flex items-center gap-3 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={company.isActive}
                                    onChange={(e) => updateField('isActive', e.target.checked)}
                                    className="w-5 h-5 rounded accent-red-600"
                                />
                                <span className="text-sm font-bold">Company Active</span>
                            </label>
                        </div>
                    </div>
                </div>

                {/* Subscription */}
                <div className="card shadow-2xl p-8 border-none bg-slate-500/[0.02]">
                    <div className="flex items-center gap-4 mb-8">
                        <div className="w-12 h-12 rounded-xl bg-orange-600/10 flex items-center justify-center text-orange-600">
                            <Shield className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-lg font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>Subscription</h2>
                            <p className="text-[9px] font-black uppercase tracking-widest opacity-30">Plan and limits</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Plan</label>
                            <select
                                value={company.subscriptionPlan}
                                onChange={(e) => handlePlanChange(e.target.value)}
                                className="input"
                            >
                                {planConfigs.length > 0 ? (
                                    planConfigs
                                        .filter(p => p.isActive !== false)
                                        .map(plan => (
                                            <option key={plan.key} value={plan.key}>
                                                {plan.name}{plan.price !== undefined ? ` - $${plan.price}/month` : ''}
                                            </option>
                                        ))
                                ) : (
                                    <>
                                        <option value="FREE_TRIAL">Free Trial</option>
                                        <option value="STARTER">Starter</option>
                                        <option value="PRO">Pro</option>
                                        <option value="ENTERPRISE">Enterprise</option>
                                    </>
                                )}
                            </select>
                        </div>
                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Type</label>
                            <select
                                value={company.subscriptionType}
                                onChange={(e) => updateField('subscriptionType', e.target.value)}
                                className="input"
                            >
                                <option value="MONTHLY">Monthly</option>
                                <option value="YEARLY">Yearly</option>
                                <option value="ONE_TIME">One Time</option>
                            </select>
                        </div>
                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">End Date</label>
                            <input
                                type="date"
                                value={company.subscriptionEndDate ? new Date(company.subscriptionEndDate).toISOString().split('T')[0] : ''}
                                onChange={(e) => updateField('subscriptionEndDate', e.target.value)}
                                className="input"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Max Jobs (-1 = Unlimited)</label>
                            <input
                                type="number"
                                value={company.maxJobs}
                                onChange={(e) => updateField('maxJobs', parseInt(e.target.value))}
                                className="input"
                            />
                        </div>
                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Max Recruiters</label>
                            <input
                                type="number"
                                value={company.maxRecruiters}
                                onChange={(e) => updateField('maxRecruiters', parseInt(e.target.value))}
                                className="input"
                            />
                        </div>
                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Max Candidates/Month</label>
                            <input
                                type="number"
                                value={company.maxCandidatesPerMonth}
                                onChange={(e) => updateField('maxCandidatesPerMonth', parseInt(e.target.value))}
                                className="input"
                            />
                        </div>
                    </div>
                </div>

                {/* Save Button */}
                <div className="flex justify-end gap-4">
                    <button
                        onClick={() => router.push('/super-admin/companies')}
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
