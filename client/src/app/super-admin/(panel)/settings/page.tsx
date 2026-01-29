'use client';

import { useState } from 'react';
import { Settings, Shield, Save, Check } from 'lucide-react';

export default function SuperAdminSettingsPage() {
    const [saved, setSaved] = useState(false);

    const handleSave = () => {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
    };

    return (
        <div className="animate-fadeIn max-w-3xl mx-auto">
            {/* Header */}
            <div className="mb-12">
                <h1 className="text-5xl font-black uppercase tracking-tighter" style={{ color: 'var(--text)' }}>
                    System <span className="text-red-600">Config</span>
                </h1>
                <p className="opacity-40 mt-2 font-black uppercase text-[10px] tracking-[0.3em]">Platform-wide settings</p>
            </div>

            {saved && (
                <div className="mb-8 p-5 bg-green-600/10 border border-green-600/30 rounded-xl flex items-center gap-3">
                    <Check className="w-5 h-5 text-green-600" />
                    <p className="text-green-600 font-bold text-sm">Settings saved successfully!</p>
                </div>
            )}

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
                                defaultValue="SAHROS"
                                className="input"
                            />
                        </div>

                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Support Email</label>
                            <input
                                type="email"
                                defaultValue="support@sahros.com"
                                className="input"
                            />
                        </div>

                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Default Trial Period (Days)</label>
                            <input
                                type="number"
                                defaultValue="14"
                                className="input"
                            />
                        </div>
                    </div>
                </div>

                {/* Subscription Plans */}
                <div className="card shadow-2xl p-10 border-none bg-slate-500/[0.02]">
                    <div className="flex items-center gap-4 mb-10">
                        <div className="w-12 h-12 rounded-xl bg-orange-600/10 flex items-center justify-center text-orange-600">
                            <Shield className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-lg font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>Subscription Plans</h2>
                            <p className="text-[9px] font-black uppercase tracking-widest opacity-30">Plan pricing and limits</p>
                        </div>
                    </div>

                    <div className="space-y-6">
                        {[
                            { name: 'Free Trial', price: 0, jobs: 2, recruiters: 1, candidates: 10 },
                            { name: 'Starter', price: 49, jobs: 5, recruiters: 3, candidates: 50 },
                            { name: 'Pro', price: 149, jobs: 25, recruiters: 10, candidates: 200 },
                            { name: 'Enterprise', price: 499, jobs: -1, recruiters: -1, candidates: -1 },
                        ].map((plan) => (
                            <div key={plan.name} className="p-6 rounded-2xl bg-slate-500/5">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="font-black text-sm uppercase tracking-tight" style={{ color: 'var(--text)' }}>{plan.name}</h3>
                                    <span className="text-red-600 font-black">${plan.price}/mo</span>
                                </div>
                                <div className="grid grid-cols-3 gap-4 text-[10px]">
                                    <div>
                                        <p className="font-bold opacity-40">Max Jobs</p>
                                        <p className="font-black text-lg">{plan.jobs === -1 ? '∞' : plan.jobs}</p>
                                    </div>
                                    <div>
                                        <p className="font-bold opacity-40">Max Recruiters</p>
                                        <p className="font-black text-lg">{plan.recruiters === -1 ? '∞' : plan.recruiters}</p>
                                    </div>
                                    <div>
                                        <p className="font-bold opacity-40">Candidates/Mo</p>
                                        <p className="font-black text-lg">{plan.candidates === -1 ? '∞' : plan.candidates}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <p className="text-[9px] font-bold opacity-30 mt-6 text-center">
                        Note: Payment integration (Stripe) will be added in a future update
                    </p>
                </div>

                {/* Save Button */}
                <div className="flex justify-end">
                    <button
                        onClick={handleSave}
                        className="p-4 px-10 rounded-xl bg-red-600 text-white font-black uppercase text-[10px] tracking-widest shadow-xl shadow-red-600/20 hover:scale-105 transition-transform flex items-center gap-3"
                    >
                        <Save className="w-4 h-4" />
                        Save Settings
                    </button>
                </div>
            </div>
        </div>
    );
}
