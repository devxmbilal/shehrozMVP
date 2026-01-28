'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { companyApi } from '@/lib/api';

export default function SettingsPage() {
    const { user, logout } = useAuth();
    const [branding, setBranding] = useState({
        name: user?.company?.name || '',
        primaryColor: user?.company?.primaryColor || '#3B82F6',
        secondaryColor: user?.company?.secondaryColor || '#1E3A8A',
    });
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');

    const handleSave = async () => {
        setSaving(true);
        try {
            await companyApi.updateBranding(branding);
            setMessage('Settings saved successfully!');
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            setMessage('Failed to save settings');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="animate-fadeIn max-w-3xl mx-auto pb-20">
            <div className="mb-12">
                <h1 className="text-4xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>System Config</h1>
                <p className="opacity-60 mt-1 font-medium italic">Architect your recruitment infrastructure and visual DNA</p>
            </div>

            {message && (
                <div className={`px-6 py-4 rounded-2xl mb-10 font-black text-[10px] uppercase tracking-[0.2em] shadow-xl animate-shake ${message.includes('success')
                    ? 'bg-green-500/10 text-green-500 border border-green-500/20'
                    : 'bg-red-500/10 text-red-500 border border-red-500/20'
                    }`}>
                    {message}
                </div>
            )}

            {/* Profile Section */}
            <div className="card shadow-2xl p-10 mb-10 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/5 rounded-bl-full -mr-10 -mt-10"></div>
                <h2 className="text-xs font-black uppercase mb-10 tracking-[0.3em] opacity-30 flex items-center gap-4">
                    Identity Parameters
                    <div className="h-px flex-1 bg-slate-500/5"></div>
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div>
                        <label className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-3 block">Operator Name</label>
                        <input type="text" value={user?.name || ''} className="input bg-slate-500/5 border-none font-bold opacity-60 shadow-inner" disabled />
                    </div>
                    <div>
                        <label className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-3 block">Authentication Email</label>
                        <input type="email" value={user?.email || ''} className="input bg-slate-500/5 border-none font-bold opacity-60 shadow-inner" disabled />
                    </div>
                    <div>
                        <label className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-3 block">Access Protocol</label>
                        <input type="text" value={user?.role || ''} className="input bg-slate-500/5 border-none font-bold opacity-60 shadow-inner" disabled />
                    </div>
                </div>
            </div>

            {/* Company Branding (Admin Only) */}
            {(user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN') && (
                <div className="card shadow-2xl p-10 mb-10 relative overflow-hidden">
                    <div className="absolute bottom-0 left-0 w-32 h-32 bg-blue-600/5 rounded-tr-full -ml-10 -mb-10"></div>
                    <h2 className="text-xs font-black uppercase mb-10 tracking-[0.3em] opacity-30 flex items-center gap-4">
                        Brand Architecture
                        <div className="h-px flex-1 bg-slate-500/5"></div>
                    </h2>
                    <div className="space-y-10">
                        {/* Logo Upload */}
                        <div className="flex flex-col sm:flex-row sm:items-center gap-10 p-8 rounded-3xl bg-slate-500/[0.03] border border-slate-500/5 relative">
                            <div className="w-28 h-28 rounded-3xl bg-white/5 border border-slate-500/10 flex items-center justify-center overflow-hidden shadow-2xl relative group">
                                {user?.company?.logo ? (
                                    <img src={user.company.logo} alt="Logo" className="w-full h-full object-contain p-2" />
                                ) : (
                                    <span className="text-5xl text-blue-600/20 font-black">{branding.name?.[0] || 'C'}</span>
                                )}
                                <div className="absolute inset-0 bg-blue-600/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                            </div>
                            <div className="space-y-4">
                                <h3 className="text-[10px] font-black uppercase tracking-[0.2em] opacity-30">Brand Signature</h3>
                                <div className="flex flex-col gap-3">
                                    <input
                                        type="file"
                                        id="logo-upload"
                                        className="hidden"
                                        accept="image/*"
                                        onChange={async (e) => {
                                            const file = e.target.files?.[0];
                                            if (!file) return;
                                            const formData = new FormData();
                                            formData.append('logo', file);
                                            try {
                                                setSaving(true);
                                                await companyApi.updateLogo(formData);
                                                setMessage('Global logo synchronized');
                                                window.location.reload();
                                            } catch (err) {
                                                setMessage('Deployment failed: logo ingest');
                                            } finally {
                                                setSaving(false);
                                            }
                                        }}
                                    />
                                    <label htmlFor="logo-upload" className="p-3 px-6 rounded-xl bg-blue-600 text-white shadow-xl shadow-blue-600/20 cursor-pointer text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-transform w-fit inline-block">
                                        Ingest New Signature
                                    </label>
                                    <p className="text-[9px] opacity-40 uppercase font-black tracking-[0.1em] italic">Scalable vector or high-resolution optimized formats only</p>
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-3 block">Corporate Designation</label>
                            <input
                                type="text"
                                value={branding.name}
                                onChange={(e) => setBranding({ ...branding, name: e.target.value })}
                                className="input font-black uppercase tracking-tight shadow-inner border-none bg-slate-500/[0.03]"
                                style={{ background: 'var(--surface-hover)', color: 'var(--text)' }}
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-10">
                            <div className="p-6 rounded-3xl bg-slate-500/[0.03] border border-slate-500/5">
                                <label className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-6 block">Primary DNA Color</label>
                                <div className="flex items-center gap-6">
                                    <div className="relative w-16 h-16 rounded-2xl overflow-hidden shadow-2xl cursor-pointer hover:scale-110 transition-transform">
                                        <input
                                            type="color"
                                            value={branding.primaryColor}
                                            onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })}
                                            className="absolute -inset-4 w-[200%] h-[200%] cursor-pointer border-none p-0"
                                        />
                                    </div>
                                    <input
                                        type="text"
                                        value={branding.primaryColor}
                                        onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })}
                                        className="input flex-1 font-mono uppercase text-xs font-black tracking-[0.2em] bg-transparent border-none text-blue-600"
                                    />
                                </div>
                            </div>
                            <div className="p-6 rounded-3xl bg-slate-500/[0.03] border border-slate-500/5">
                                <label className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-6 block">Accent Frequency</label>
                                <div className="flex items-center gap-6">
                                    <div className="relative w-16 h-16 rounded-2xl overflow-hidden shadow-2xl cursor-pointer hover:scale-110 transition-transform">
                                        <input
                                            type="color"
                                            value={branding.secondaryColor}
                                            onChange={(e) => setBranding({ ...branding, secondaryColor: e.target.value })}
                                            className="absolute -inset-4 w-[200%] h-[200%] cursor-pointer border-none p-0"
                                        />
                                    </div>
                                    <input
                                        type="text"
                                        value={branding.secondaryColor}
                                        onChange={(e) => setBranding({ ...branding, secondaryColor: e.target.value })}
                                        className="input flex-1 font-mono uppercase text-xs font-black tracking-[0.2em] bg-transparent border-none text-indigo-600"
                                    />
                                </div>
                            </div>
                        </div>

                        <button onClick={handleSave} disabled={saving} className="w-full p-5 rounded-2xl bg-blue-600 text-white shadow-2xl shadow-blue-600/30 font-black uppercase text-[10px] tracking-[0.3em] hover:scale-[1.02] transition-transform flex items-center justify-center gap-4">
                            {saving ? (
                                <><span className="animate-spin text-xl">⟳</span> Synchronizing parameters...</>
                            ) : (
                                'Commit Brand Synthesis'
                            )}
                        </button>
                    </div>
                </div>
            )}

            {/* Danger Zone */}
            <div className="card border-red-500/20 bg-red-500/[0.03] shadow-2xl p-10 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-red-600 opacity-20"></div>
                <h2 className="text-xs font-black uppercase mb-10 tracking-[0.3em] text-red-600 italic flex items-center gap-4">
                    Critical Protocols
                    <div className="h-px flex-1 bg-red-600/10"></div>
                </h2>
                <div className="flex flex-col sm:flex-row items-center justify-between gap-10 p-8 rounded-3xl bg-white/[0.02] border border-red-600/10 relative">
                    <div>
                        <p className="font-black text-xs uppercase tracking-tight mb-2" style={{ color: 'var(--text)' }}>Terminate Active Session</p>
                        <p className="text-[10px] opacity-40 uppercase font-black tracking-widest italic">All encrypted buffers will be flushed and re-authentication enforced.</p>
                    </div>
                    <button onClick={logout} className="p-4 px-10 rounded-xl bg-red-600 hover:bg-red-700 text-white shadow-2xl shadow-red-600/30 font-black uppercase text-[10px] tracking-widest hover:scale-105 transition-transform">
                        EXECUTE LOGOUT
                    </button>
                </div>
            </div>
        </div>
    );
}
