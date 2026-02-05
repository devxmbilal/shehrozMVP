'use client';

import SuperAdminLayout from '../(panel)/layout';
import { useState, useEffect } from 'react';
import { Settings, Shield, Save, Check, Loader2, Edit2, X, Plus, Trash2 } from 'lucide-react';
import { API_URL } from '@/lib/api';

interface SubscriptionPlan {
    name: string;
    key: string;
    price: number;
    maxJobs: number;
    maxRecruiters: number;
    maxCandidatesPerMonth: number;
    durationDays: number;
    isActive: boolean;
}

interface SystemConfig {
    platformName: string;
    supportEmail: string;
    defaultTrialDays: number;
    subscriptionPlans: SubscriptionPlan[];
}

function SuperAdminSettingsPage() {
    const [saved, setSaved] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [editingPlan, setEditingPlan] = useState<string | null>(null);
    const [showAddPlan, setShowAddPlan] = useState(false);
    const [newPlan, setNewPlan] = useState<SubscriptionPlan>({
        name: '',
        key: '',
        price: 0,
        maxJobs: 5,
        maxRecruiters: 3,
        maxCandidatesPerMonth: 50,
        durationDays: 30,
        isActive: true
    });
    const [config, setConfig] = useState<SystemConfig>({
        platformName: 'SAHROS',
        supportEmail: 'support@sahros.com',
        defaultTrialDays: 14,
        subscriptionPlans: []
    });

    useEffect(() => {
        fetchConfig();
    }, []);

    const fetchConfig = async () => {
        try {
            const token = localStorage.getItem('superAdminToken');
            const res = await fetch(`${API_URL}/super-admin/system-config`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            if (res.ok) {
                const data = await res.json();
                setConfig(data.config);
            }
        } catch (error) {
            console.error('Failed to fetch config:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const token = localStorage.getItem('superAdminToken');
            const res = await fetch(`${API_URL}/super-admin/system-config`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(config)
            });

            if (res.ok) {
                setSaved(true);
                setTimeout(() => setSaved(false), 3000);
            }
        } catch (error) {
            console.error('Failed to save config:', error);
        } finally {
            setSaving(false);
        }
    };

    const updatePlanField = (planKey: string, field: keyof SubscriptionPlan, value: any) => {
        setConfig(prev => ({
            ...prev,
            subscriptionPlans: prev.subscriptionPlans.map(plan =>
                plan.key === planKey ? { ...plan, [field]: value } : plan
            )
        }));
    };

    const addNewPlan = () => {
        if (!newPlan.name || !newPlan.key) return;

        // Check if key already exists
        if (config.subscriptionPlans.some(p => p.key === newPlan.key)) {
            alert('A plan with this key already exists');
            return;
        }

        setConfig(prev => ({
            ...prev,
            subscriptionPlans: [...prev.subscriptionPlans, { ...newPlan }]
        }));

        setNewPlan({
            name: '',
            key: '',
            price: 0,
            maxJobs: 5,
            maxRecruiters: 3,
            maxCandidatesPerMonth: 50,
            durationDays: 30,
            isActive: true
        });
        setShowAddPlan(false);
    };

    const deletePlan = (planKey: string) => {
        if (!confirm('Are you sure you want to delete this plan?')) return;

        setConfig(prev => ({
            ...prev,
            subscriptionPlans: prev.subscriptionPlans.filter(p => p.key !== planKey)
        }));
        setEditingPlan(null);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96">
                <Loader2 className="w-8 h-8 animate-spin text-red-600" />
            </div>
        );
    }

    return (
        <div className="animate-fadeIn max-w-4xl mx-auto">
            {/* Toast */}
            {saved && (
                <div className="fixed top-6 right-6 z-50 p-4 px-6 bg-green-600 text-white rounded-xl shadow-2xl flex items-center gap-3">
                    <Check className="w-5 h-5" />
                    <p className="font-bold text-sm">Settings saved successfully!</p>
                </div>
            )}

            {/* Header */}
            <div className="mb-12">
                <h1 className="text-5xl font-black uppercase tracking-tighter" style={{ color: 'var(--text)' }}>
                    System <span className="text-red-600">Config</span>
                </h1>
                <p className="opacity-40 mt-2 font-black uppercase text-[10px] tracking-[0.3em]">Platform-wide settings</p>
            </div>

            <div className="space-y-8">
                {/* Platform Settings */}
                <div className="card shadow-2xl p-10 border-none bg-slate-500/[0.02]">
                    <div className="flex items-center gap-4 mb-10">
                        <div className="w-12 h-12 rounded-xl bg-red-600/10 flex items-center justify-center text-red-600">
                            <Settings className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-lg font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>Platform Settings</h2>
                            <p className="text-[9px] font-black uppercase tracking-widest opacity-30">General configuration</p>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Platform Name</label>
                            <input
                                type="text"
                                value={config.platformName}
                                onChange={(e) => setConfig(prev => ({ ...prev, platformName: e.target.value }))}
                                className="input"
                            />
                        </div>

                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Support Email</label>
                            <input
                                type="email"
                                value={config.supportEmail}
                                onChange={(e) => setConfig(prev => ({ ...prev, supportEmail: e.target.value }))}
                                className="input"
                            />
                        </div>

                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Default Trial Period (Days)</label>
                            <input
                                type="number"
                                value={config.defaultTrialDays}
                                onChange={(e) => setConfig(prev => ({ ...prev, defaultTrialDays: parseInt(e.target.value) || 14 }))}
                                className="input"
                            />
                        </div>
                    </div>
                </div>

                {/* Subscription Plans */}
                <div className="card shadow-2xl p-10 border-none bg-slate-500/[0.02]">
                    <div className="flex items-center justify-between mb-10">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-orange-600/10 flex items-center justify-center text-orange-600">
                                <Shield className="w-6 h-6" />
                            </div>
                            <div>
                                <h2 className="text-lg font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>Subscription Plans</h2>
                                <p className="text-[9px] font-black uppercase tracking-widest opacity-30">Plan pricing and limits</p>
                            </div>
                        </div>
                        <button
                            onClick={() => setShowAddPlan(true)}
                            className="p-3 px-5 rounded-xl bg-green-600 text-white font-black uppercase text-[10px] tracking-widest flex items-center gap-2 hover:scale-105 transition-transform"
                        >
                            <Plus className="w-4 h-4" />
                            Add Plan
                        </button>
                    </div>

                    {/* Add New Plan Form */}
                    {showAddPlan && (
                        <div className="mb-8 p-6 rounded-2xl bg-green-600/10 border-2 border-green-600/30">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="font-black text-sm uppercase tracking-tight text-green-600">Add New Plan</h3>
                                <button onClick={() => setShowAddPlan(false)} className="p-2 rounded-lg bg-slate-500/10 hover:bg-slate-500/20">
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                                <div>
                                    <label className="text-[9px] font-bold opacity-40 block mb-1">Plan Name *</label>
                                    <input
                                        type="text"
                                        value={newPlan.name}
                                        onChange={(e) => setNewPlan({ ...newPlan, name: e.target.value })}
                                        placeholder="e.g. Business"
                                        className="input text-sm py-2"
                                    />
                                </div>
                                <div>
                                    <label className="text-[9px] font-bold opacity-40 block mb-1">Key (unique) *</label>
                                    <input
                                        type="text"
                                        value={newPlan.key}
                                        onChange={(e) => setNewPlan({ ...newPlan, key: e.target.value.toUpperCase().replace(/\s+/g, '_') })}
                                        placeholder="e.g. BUSINESS"
                                        className="input text-sm py-2"
                                    />
                                </div>
                                <div>
                                    <label className="text-[9px] font-bold opacity-40 block mb-1">Price ($/mo)</label>
                                    <input
                                        type="number"
                                        value={newPlan.price}
                                        onChange={(e) => setNewPlan({ ...newPlan, price: parseInt(e.target.value) || 0 })}
                                        className="input text-sm py-2"
                                    />
                                </div>
                                <div>
                                    <label className="text-[9px] font-bold opacity-40 block mb-1">Duration (days)</label>
                                    <input
                                        type="number"
                                        value={newPlan.durationDays}
                                        onChange={(e) => setNewPlan({ ...newPlan, durationDays: parseInt(e.target.value) || 30 })}
                                        className="input text-sm py-2"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-4 mb-4">
                                <div>
                                    <label className="text-[9px] font-bold opacity-40 block mb-1">Max Jobs</label>
                                    <input
                                        type="number"
                                        value={newPlan.maxJobs}
                                        onChange={(e) => setNewPlan({ ...newPlan, maxJobs: parseInt(e.target.value) })}
                                        className="input text-sm py-2"
                                    />
                                </div>
                                <div>
                                    <label className="text-[9px] font-bold opacity-40 block mb-1">Max Recruiters</label>
                                    <input
                                        type="number"
                                        value={newPlan.maxRecruiters}
                                        onChange={(e) => setNewPlan({ ...newPlan, maxRecruiters: parseInt(e.target.value) })}
                                        className="input text-sm py-2"
                                    />
                                </div>
                                <div>
                                    <label className="text-[9px] font-bold opacity-40 block mb-1">Candidates/Mo</label>
                                    <input
                                        type="number"
                                        value={newPlan.maxCandidatesPerMonth}
                                        onChange={(e) => setNewPlan({ ...newPlan, maxCandidatesPerMonth: parseInt(e.target.value) })}
                                        className="input text-sm py-2"
                                    />
                                </div>
                            </div>

                            <button
                                onClick={addNewPlan}
                                disabled={!newPlan.name || !newPlan.key}
                                className="w-full p-3 rounded-xl bg-green-600 text-white font-black uppercase text-[10px] tracking-widest disabled:opacity-50 hover:scale-[1.02] transition-transform"
                            >
                                Add Plan
                            </button>
                        </div>
                    )}

                    <div className="space-y-6">
                        {config.subscriptionPlans.map((plan) => (
                            <div
                                key={plan.key}
                                className={`p-6 rounded-2xl transition-all ${editingPlan === plan.key ? 'bg-red-600/10 ring-2 ring-red-600/30' : 'bg-slate-500/5 hover:bg-slate-500/10 cursor-pointer'}`}
                                onClick={() => editingPlan !== plan.key && setEditingPlan(plan.key)}
                            >
                                {editingPlan === plan.key ? (
                                    // Edit Mode
                                    <div className="space-y-4" onClick={(e) => e.stopPropagation()}>
                                        <div className="flex items-center justify-between mb-4">
                                            <h3 className="font-black text-sm uppercase tracking-tight text-red-600">{plan.name}</h3>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() => deletePlan(plan.key)}
                                                    className="p-2 rounded-lg bg-red-600/20 text-red-600 hover:bg-red-600/30 transition-colors"
                                                    title="Delete Plan"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => setEditingPlan(null)}
                                                    className="p-2 rounded-lg bg-slate-500/10 hover:bg-slate-500/20 transition-colors"
                                                >
                                                    <X className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                            <div>
                                                <label className="text-[9px] font-bold opacity-40 block mb-1">Price ($/mo)</label>
                                                <input
                                                    type="number"
                                                    value={plan.price}
                                                    onChange={(e) => updatePlanField(plan.key, 'price', parseInt(e.target.value) || 0)}
                                                    className="input text-sm py-2"
                                                />
                                            </div>
                                            <div>
                                                <label className="text-[9px] font-bold opacity-40 block mb-1">Max Jobs</label>
                                                <input
                                                    type="number"
                                                    value={plan.maxJobs}
                                                    onChange={(e) => updatePlanField(plan.key, 'maxJobs', parseInt(e.target.value))}
                                                    className="input text-sm py-2"
                                                    placeholder="-1 for unlimited"
                                                />
                                            </div>
                                            <div>
                                                <label className="text-[9px] font-bold opacity-40 block mb-1">Max Recruiters</label>
                                                <input
                                                    type="number"
                                                    value={plan.maxRecruiters}
                                                    onChange={(e) => updatePlanField(plan.key, 'maxRecruiters', parseInt(e.target.value))}
                                                    className="input text-sm py-2"
                                                    placeholder="-1 for unlimited"
                                                />
                                            </div>
                                            <div>
                                                <label className="text-[9px] font-bold opacity-40 block mb-1">Candidates/Mo</label>
                                                <input
                                                    type="number"
                                                    value={plan.maxCandidatesPerMonth}
                                                    onChange={(e) => updatePlanField(plan.key, 'maxCandidatesPerMonth', parseInt(e.target.value))}
                                                    className="input text-sm py-2"
                                                    placeholder="-1 for unlimited"
                                                />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4 pt-2">
                                            <div>
                                                <label className="text-[9px] font-bold opacity-40 block mb-1">Duration Days</label>
                                                <input
                                                    type="number"
                                                    value={plan.durationDays}
                                                    onChange={(e) => updatePlanField(plan.key, 'durationDays', parseInt(e.target.value) || 30)}
                                                    className="input text-sm py-2"
                                                />
                                            </div>
                                            <div className="flex items-end">
                                                <label className="flex items-center gap-2 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={plan.isActive}
                                                        onChange={(e) => updatePlanField(plan.key, 'isActive', e.target.checked)}
                                                        className="w-4 h-4 rounded accent-red-600"
                                                    />
                                                    <span className="text-[10px] font-bold opacity-60">Plan Active</span>
                                                </label>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    // View Mode
                                    <>
                                        <div className="flex items-center justify-between mb-4">
                                            <div className="flex items-center gap-3">
                                                <h3 className="font-black text-sm uppercase tracking-tight" style={{ color: 'var(--text)' }}>{plan.name}</h3>
                                                {!plan.isActive && (
                                                    <span className="text-[8px] font-black px-2 py-0.5 rounded bg-red-600/20 text-red-600">DISABLED</span>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-red-600 font-black">${plan.price}/mo</span>
                                                <Edit2 className="w-4 h-4 opacity-30" />
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-4 gap-4 text-[10px]">
                                            <div>
                                                <p className="font-bold opacity-40">Max Jobs</p>
                                                <p className="font-black text-lg">{plan.maxJobs === -1 ? '∞' : plan.maxJobs}</p>
                                            </div>
                                            <div>
                                                <p className="font-bold opacity-40">Max Recruiters</p>
                                                <p className="font-black text-lg">{plan.maxRecruiters === -1 ? '∞' : plan.maxRecruiters}</p>
                                            </div>
                                            <div>
                                                <p className="font-bold opacity-40">Candidates/Mo</p>
                                                <p className="font-black text-lg">{plan.maxCandidatesPerMonth === -1 ? '∞' : plan.maxCandidatesPerMonth}</p>
                                            </div>
                                            <div>
                                                <p className="font-bold opacity-40">Duration</p>
                                                <p className="font-black text-lg">{plan.durationDays}d</p>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>
                        ))}
                    </div>

                    <p className="text-[9px] font-bold opacity-30 mt-6 text-center">
                        Note: -1 = Unlimited • Click plan to edit • Don't forget to save changes
                    </p>
                </div>

                {/* Save Button */}
                <div className="flex justify-end">
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="p-4 px-10 rounded-xl bg-red-600 text-white font-black uppercase text-[10px] tracking-widest shadow-xl shadow-red-600/20 hover:scale-105 transition-transform flex items-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {saving ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                Saving...
                            </>
                        ) : (
                            <>
                                <Save className="w-4 h-4" />
                                Save Settings
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function SettingsPageWrapper() {
    return (
        <SuperAdminLayout>
            <SuperAdminSettingsPage />
        </SuperAdminLayout>
    );
}
