'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, ArrowLeft, User, Mail, Lock, Phone } from 'lucide-react';
import { API_URL } from '@/lib/api';

export default function NewCompanyPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [planConfigs, setPlanConfigs] = useState<Array<{ name: string; key: string; price?: number; durationDays?: number; isActive?: boolean }>>([]);
    const [plansLoading, setPlansLoading] = useState(true);
    const [formData, setFormData] = useState({
        companyName: '',
        companyEmail: '',
        companyPhone: '',
        adminName: '',
        adminEmail: '',
        adminPassword: '',
        subscriptionPlan: 'FREE_TRIAL',
    });

    useEffect(() => {
        const fetchPlans = async () => {
            try {
                const token = localStorage.getItem('superAdminToken');
                const res = await fetch(`${API_URL}/super-admin/system-config`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (res.ok) {
                    const data = await res.json();
                    const plans = (data.config?.subscriptionPlans || []).filter((p: any) => p.isActive !== false);
                    setPlanConfigs(plans);
                    if (plans.length > 0) {
                        const hasFree = plans.some((p: any) => p.key === 'FREE_TRIAL');
                        if (!hasFree) {
                            setFormData(prev => ({ ...prev, subscriptionPlan: plans[0].key }));
                        }
                    }
                }
            } catch (err) {
                console.error('Failed to fetch plan configs:', err);
            } finally {
                setPlansLoading(false);
            }
        };
        fetchPlans();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const token = localStorage.getItem('superAdminToken');
            const res = await fetch(`${API_URL}/super-admin/companies`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(formData),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to create company');
            }

            router.push(`/super-admin/companies/${data.company._id}`);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="animate-fadeIn max-w-3xl mx-auto">
            {/* Header */}
            <div className="mb-12">
                <button
                    onClick={() => router.back()}
                    className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40 hover:opacity-100 transition-opacity flex items-center gap-2 mb-6"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Back to Organizations
                </button>
                <h1 className="text-5xl font-black uppercase tracking-tighter" style={{ color: 'var(--text)' }}>
                    New <span className="text-red-600">Organization</span>
                </h1>
                <p className="opacity-40 mt-2 font-black uppercase text-[10px] tracking-[0.3em]">Register a new company and create admin account</p>
            </div>

            {error && (
                <div className="mb-8 p-5 bg-red-600/10 border border-red-600/30 rounded-xl">
                    <p className="text-red-600 font-bold text-sm">{error}</p>
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-10">
                {/* Company Details */}
                <div className="card shadow-2xl p-10 border-none bg-slate-500/[0.02]">
                    <div className="flex items-center gap-4 mb-10">
                        <div className="w-12 h-12 rounded-xl bg-red-600/10 flex items-center justify-center text-red-600">
                            <Building2 className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-lg font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>Company Details</h2>
                            <p className="text-[9px] font-black uppercase tracking-widest opacity-30">Organization information</p>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Company Name *</label>
                            <input
                                type="text"
                                value={formData.companyName}
                                onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                                className="input"
                                placeholder="Bambly Inc."
                                required
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Company Email *</label>
                                <input
                                    type="email"
                                    value={formData.companyEmail}
                                    onChange={(e) => setFormData({ ...formData, companyEmail: e.target.value })}
                                    className="input"
                                    placeholder="info@bambly.com"
                                    required
                                />
                            </div>
                            <div>
                                <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Phone</label>
                                <input
                                    type="tel"
                                    value={formData.companyPhone}
                                    onChange={(e) => setFormData({ ...formData, companyPhone: e.target.value })}
                                    className="input"
                                    placeholder="+1 234 567 8900"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Subscription Plan *</label>
                            <select
                                value={formData.subscriptionPlan}
                                onChange={(e) => setFormData({ ...formData, subscriptionPlan: e.target.value })}
                                className="input cursor-pointer"
                                required
                            >
                                {planConfigs.length > 0 ? (
                                    planConfigs.map((plan) => (
                                        <option key={plan.key} value={plan.key}>
                                            {plan.name}{plan.price !== undefined ? ` - $${plan.price}/month` : ''}
                                        </option>
                                    ))
                                ) : (
                                    <>
                                        <option value="FREE_TRIAL">Free Trial (14 days)</option>
                                        <option value="STARTER">Starter - $49/month</option>
                                        <option value="PRO">Pro - $149/month</option>
                                        <option value="ENTERPRISE">Enterprise - $499/month</option>
                                    </>
                                )}
                            </select>
                            {plansLoading && (
                                <p className="text-[9px] font-bold opacity-30 mt-2">Loading plans…</p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Admin User */}
                <div className="card shadow-2xl p-10 border-none bg-slate-500/[0.02]">
                    <div className="flex items-center gap-4 mb-10">
                        <div className="w-12 h-12 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-600">
                            <User className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-lg font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>Admin Account</h2>
                            <p className="text-[9px] font-black uppercase tracking-widest opacity-30">Company administrator credentials</p>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Admin Name *</label>
                            <input
                                type="text"
                                value={formData.adminName}
                                onChange={(e) => setFormData({ ...formData, adminName: e.target.value })}
                                className="input"
                                placeholder="John Doe"
                                required
                            />
                        </div>

                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Admin Email *</label>
                            <input
                                type="email"
                                value={formData.adminEmail}
                                onChange={(e) => setFormData({ ...formData, adminEmail: e.target.value })}
                                className="input"
                                placeholder="admin@bambly.com"
                                required
                            />
                        </div>

                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Admin Password *</label>
                            <input
                                type="password"
                                value={formData.adminPassword}
                                onChange={(e) => setFormData({ ...formData, adminPassword: e.target.value })}
                                className="input"
                                placeholder="••••••••••••"
                                minLength={6}
                                required
                            />
                            <p className="text-[9px] font-bold opacity-30 mt-2">Minimum 6 characters</p>
                        </div>
                    </div>
                </div>

                {/* Submit */}
                <div className="flex justify-end gap-4">
                    <button
                        type="button"
                        onClick={() => router.back()}
                        className="btn btn-secondary px-8"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        className="p-4 px-10 rounded-xl bg-red-600 text-white shadow-xl shadow-red-600/20 font-black uppercase text-[10px] tracking-widest hover:scale-105 transition-transform disabled:opacity-50"
                    >
                        {loading ? 'Creating...' : 'Create Organization'}
                    </button>
                </div>
            </form>
        </div>
    );
}
