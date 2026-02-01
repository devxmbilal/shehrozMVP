'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import api, { companyApi } from '@/lib/api';
import {
    Mail, Check, AlertCircle, RefreshCw, Eye, EyeOff,
    User, Palette, Shield, LogOut, ChevronRight, LayoutGrid, Target, Filter
} from 'lucide-react';
import { useRouter } from 'next/navigation';

interface EmailSettings {
    email: string;
    appPassword: string;
    pollingInterval: number;
    autoAddThreshold: number;
    targetJobId?: string | null;
    hasPassword?: boolean;
}

interface Job {
    _id: string;
    title: string;
    status: string;
}

type TabType = 'profile' | 'branding' | 'email' | 'security';

export default function SettingsPage() {
    const { user, logout } = useAuth();
    const router = useRouter();
    const [activeTab, setActiveTab] = useState<TabType>('profile');

    // Branding State
    const [branding, setBranding] = useState({
        name: user?.company?.name || '',
        primaryColor: user?.company?.primaryColor || '#000000',
        secondaryColor: user?.company?.secondaryColor || '#666666',
    });

    // Email Settings State
    const [emailSettings, setEmailSettings] = useState<EmailSettings>({
        email: '',
        appPassword: '',
        pollingInterval: 5,
        autoAddThreshold: 70,
        targetJobId: ''
    });

    // Jobs for dropdown
    const [activeJobs, setActiveJobs] = useState<Job[]>([]);

    const [showPassword, setShowPassword] = useState(false);
    const [saving, setSaving] = useState(false);
    const [emailSaving, setEmailSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        if (user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN') {
            fetchEmailConfig();
            fetchActiveJobs();
        }
    }, [user]);

    const fetchEmailConfig = async () => {
        try {
            const res = await api.get('/email-agent/config');
            if (res.data.config) {
                setEmailSettings({
                    email: res.data.config.email || '',
                    appPassword: '',
                    pollingInterval: res.data.config.pollingInterval || 5,
                    autoAddThreshold: res.data.config.autoAddThreshold || 70,
                    targetJobId: res.data.config.targetJobId || '',
                    hasPassword: res.data.config.hasPassword
                });
            }
        } catch (error) {
            console.error('Failed to fetch email config', error);
        }
    };

    const fetchActiveJobs = async () => {
        try {
            // Assuming this endpoint exists and returns jobs
            const res = await api.get('/jobs?status=ACTIVE');
            if (res.data.jobs) {
                setActiveJobs(res.data.jobs);
            }
        } catch (error) {
            console.error('Failed to fetch jobs', error);
        }
    };

    const handleSaveBranding = async () => {
        setSaving(true);
        setError('');
        setMessage('');
        try {
            await companyApi.updateBranding(branding);
            setMessage('Brand settings updated successfully!');
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            setError('Failed to save brand settings');
        } finally {
            setSaving(false);
        }
    };

    const handleSaveEmailSettings = async () => {
        // Validation
        if (!emailSettings.email) {
            setError('Gmail address is required');
            return;
        }
        if (!emailSettings.hasPassword && !emailSettings.appPassword) {
            setError('App password is required for initial setup');
            return;
        }

        setEmailSaving(true);
        setError('');
        setMessage('');
        try {
            await api.put('/email-agent/config', emailSettings);
            setMessage('Email integration secured & updated!');
            await fetchEmailConfig();
            setTimeout(() => setMessage(''), 3000);
        } catch (error: any) {
            setError(error.response?.data?.error || 'Failed to update email settings');
        } finally {
            setEmailSaving(false);
        }
    };

    const tabs = [
        { id: 'profile' as TabType, label: 'Identity & Access', icon: User, description: 'Personal account details' },
        { id: 'branding' as TabType, label: 'Brand Aesthetics', icon: Palette, description: 'Visual identity & logos', adminOnly: true },
        { id: 'email' as TabType, label: 'Email Neural Net', icon: Mail, description: 'AI Agent configuration', adminOnly: true },
        { id: 'security' as TabType, label: 'Security Protocols', icon: Shield, description: 'Session management' },
    ];

    const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';

    return (
        <div className="flex h-[calc(100vh-100px)] gap-8 max-w-7xl mx-auto p-6 animate-fadeIn">
            {/* Sidebar */}
            <div className="w-1/4 min-w-[280px] space-y-6">
                <div className="mb-8 pl-2">
                    <h1 className="text-3xl font-black uppercase tracking-tighter text-zinc-900 dark:text-zinc-100">
                        Control <span className="text-zinc-400">Center</span>
                    </h1>
                    <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest mt-2">System Configuration v2.0</p>
                </div>

                <div className="space-y-1">
                    {tabs.map((tab) => {
                        if (tab.adminOnly && !isAdmin) return null;
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className="w-full p-4 rounded-xl flex items-center gap-4 transition-all group relative overflow-hidden"
                                style={{
                                    backgroundColor: isActive ? 'var(--primary)' : 'transparent',
                                    color: isActive ? 'white' : 'var(--text-secondary)'
                                }}
                            >
                                <div className="p-2 rounded-lg transition-colors" style={{ backgroundColor: isActive ? 'rgba(255,255,255,0.1)' : 'var(--surface)' }}>
                                    <tab.icon className="w-4 h-4" style={{ color: isActive ? 'white' : 'var(--text-secondary)' }} />
                                </div>
                                <div className="text-left flex-1">
                                    <p className={`text-[11px] font-black uppercase tracking-widest ${isActive ? 'opacity-100' : 'opacity-70'}`}>
                                        {tab.label}
                                    </p>
                                    <p className={`text-[9px] font-medium leading-none mt-1 ${isActive ? 'opacity-60' : 'opacity-40'}`}>
                                        {tab.description}
                                    </p>
                                </div>
                                {isActive && <ChevronRight className="w-4 h-4 opacity-50" />}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 backdrop-blur-sm rounded-[2rem] border shadow-2xl overflow-hidden flex flex-col relative" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--surface-border)', color: 'var(--text)' }}>

                {/* Status Messages */}
                {(message || error) && (
                    <div className="absolute top-6 right-6 z-50 animate-shake">
                        <div className={`px-6 py-3 rounded-lg flex items-center gap-3 shadow-xl backdrop-blur-md border ${message
                            ? 'bg-emerald-50 border-emerald-100 text-emerald-600'
                            : 'bg-rose-50 border-rose-100 text-rose-600'
                            }`}>
                            {message ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                            <span className="text-[10px] font-black uppercase tracking-widest">
                                {message || error}
                            </span>
                        </div>
                    </div>
                )}

                <div className="flex-1 p-10 overflow-y-auto">
                    {/* Header for Content */}
                    <div className="mb-10 flex items-end justify-between border-b border-zinc-100 dark:border-zinc-800 pb-6">
                        <div>
                            <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-3 text-zinc-900 dark:text-white">
                                {tabs.find(t => t.id === activeTab)?.icon && (() => {
                                    const Icon = tabs.find(t => t.id === activeTab)?.icon!;
                                    return <Icon className="w-5 h-5 text-zinc-400" />;
                                })()}
                                {tabs.find(t => t.id === activeTab)?.label}
                            </h2>
                            <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest mt-2 ml-8">
                                {tabs.find(t => t.id === activeTab)?.description}
                            </p>
                        </div>
                    </div>

                    {/* Content Components */}

                    {/* PROFILE TAB */}
                    {activeTab === 'profile' && (
                        <div className="space-y-8 animate-fadeIn max-w-2xl">
                            <div className="grid grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-[9px] font-black uppercase tracking-widest text-zinc-400 ml-1">Operator Name</label>
                                    <div className="p-4 rounded-xl font-bold" style={{ backgroundColor: 'var(--surface)', borderWidth: '1px', borderColor: 'var(--surface-border)', color: 'var(--text)' }}>
                                        {user?.name}
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[9px] font-black uppercase tracking-widest text-zinc-400 ml-1">Access Protocol</label>
                                    <div className="p-4 rounded-xl font-bold flex items-center gap-2" style={{ backgroundColor: 'var(--surface)', borderWidth: '1px', borderColor: 'var(--surface-border)', color: 'var(--text)' }}>
                                        <Shield className="w-4 h-4 text-zinc-400" />
                                        {user?.role}
                                    </div>
                                </div>
                                <div className="col-span-2 space-y-2">
                                    <label className="text-[9px] font-black uppercase tracking-widest text-zinc-400 ml-1">Authentication Email</label>
                                    <div className="p-4 rounded-xl font-bold" style={{ backgroundColor: 'var(--surface)', borderWidth: '1px', borderColor: 'var(--surface-border)', color: 'var(--text)' }}>
                                        {user?.email}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* BRANDING TAB */}
                    {activeTab === 'branding' && isAdmin && (
                        <div className="space-y-10 animate-fadeIn max-w-3xl">
                            {/* Logo Section */}
                            <div className="flex gap-8 items-start p-8 rounded-2xl border" style={{ backgroundColor: 'var(--surface-light)', borderColor: 'var(--surface-border)' }}>
                                <div className="w-28 h-28 rounded-xl border flex items-center justify-center p-4 shadow-sm shrink-0 group relative overflow-hidden" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--surface-border)' }}>
                                    {user?.company?.logo ? (
                                        <img src={user.company.logo} alt="Logo" className="w-full h-full object-contain" />
                                    ) : (
                                        <span className="text-4xl font-black text-zinc-200">{branding.name?.[0]}</span>
                                    )}
                                    <div className="absolute inset-0 bg-zinc-900/80 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                        <Palette className="text-white w-6 h-6" />
                                    </div>
                                </div>
                                <div className="flex-1 space-y-4">
                                    <div>
                                        <h3 className="text-sm font-black uppercase tracking-tight text-zinc-900">Corporate Signature</h3>
                                        <p className="text-[10px] text-zinc-500 mt-1 font-medium">Accepts SVG, PNG, JPG (Max 2MB)</p>
                                    </div>
                                    <div className="flex gap-3 pt-2">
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
                                                    setError('Deployment failed: logo ingest');
                                                } finally {
                                                    setSaving(false);
                                                }
                                            }}
                                        />
                                        <label htmlFor="logo-upload" className="btn bg-zinc-900 text-white text-[10px] font-bold uppercase tracking-widest py-3 px-6 rounded-lg cursor-pointer hover:bg-black transition-colors shadow-lg shadow-zinc-900/10">
                                            Upload Asset
                                        </label>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-8">
                                <div className="space-y-3">
                                    <label className="text-[9px] font-black uppercase tracking-widest text-zinc-400 ml-1">Primary Color DNA</label>
                                    <div className="flex items-center gap-4 group p-2 pr-4 rounded-xl shadow-sm" style={{ backgroundColor: 'var(--surface)', borderWidth: '1px', borderColor: 'var(--surface-border)' }}>
                                        <div className="w-12 h-12 rounded-lg relative overflow-hidden cursor-pointer ring-1 ring-zinc-100">
                                            <input
                                                type="color"
                                                value={branding.primaryColor}
                                                onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })}
                                                className="absolute inset-0 w-[150%] h-[150%] -top-1/4 -left-1/4 cursor-pointer p-0 border-none"
                                            />
                                        </div>
                                        <input
                                            type="text"
                                            value={branding.primaryColor}
                                            onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })}
                                            className="bg-transparent font-mono text-xs font-bold text-zinc-600 focus:text-zinc-900 outline-none w-full uppercase"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-3">
                                    <label className="text-[9px] font-black uppercase tracking-widest text-zinc-400 ml-1">Accent Frequency</label>
                                    <div className="flex items-center gap-4 group p-2 pr-4 rounded-xl shadow-sm" style={{ backgroundColor: 'var(--surface)', borderWidth: '1px', borderColor: 'var(--surface-border)' }}>
                                        <div className="w-12 h-12 rounded-lg relative overflow-hidden cursor-pointer ring-1 ring-zinc-100">
                                            <input
                                                type="color"
                                                value={branding.secondaryColor}
                                                onChange={(e) => setBranding({ ...branding, secondaryColor: e.target.value })}
                                                className="absolute inset-0 w-[150%] h-[150%] -top-1/4 -left-1/4 cursor-pointer p-0 border-none"
                                            />
                                        </div>
                                        <input
                                            type="text"
                                            value={branding.secondaryColor}
                                            onChange={(e) => setBranding({ ...branding, secondaryColor: e.target.value })}
                                            className="bg-transparent font-mono text-xs font-bold text-zinc-600 focus:text-zinc-900 outline-none w-full uppercase"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="pt-6 border-t border-zinc-100">
                                <button
                                    onClick={handleSaveBranding}
                                    disabled={saving}
                                    className="w-full py-4 rounded-xl bg-zinc-900 text-white font-black uppercase tracking-[0.2em] text-xs hover:bg-black transition-all shadow-xl shadow-zinc-900/10 disabled:opacity-50 flex items-center justify-center gap-3"
                                >
                                    {saving && <RefreshCw className="w-4 h-4 animate-spin" />}
                                    {saving ? 'Synchronizing...' : 'Save Brand Parameters'}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* EMAIL INTEGRATION TAB */}
                    {activeTab === 'email' && isAdmin && (
                        <div className="space-y-10 animate-fadeIn h-full flex flex-col max-w-3xl">
                            <div className="p-8 rounded-2xl border" style={{ backgroundColor: 'var(--surface-light)', borderColor: 'var(--surface-border)' }}>
                                <div className="grid grid-cols-2 gap-x-8 gap-y-8">
                                    <div className="col-span-2 space-y-3">
                                        <label className="text-[9px] font-black uppercase tracking-widest text-zinc-400 ml-1 flex items-center justify-between">
                                            Gmail Address
                                            <span className="text-rose-500/80 font-bold">*REQUIRED</span>
                                        </label>
                                        <input
                                            type="email"
                                            value={emailSettings.email}
                                            onChange={(e) => setEmailSettings({ ...emailSettings, email: e.target.value })}
                                            className="w-full p-4 rounded-xl border font-bold shadow-sm transition-all outline-none"
                                            style={{ backgroundColor: 'var(--surface)', color: 'var(--text)', borderColor: !emailSettings.email && error ? '#fca5a5' : 'var(--surface-border)' }}
                                            placeholder="recruitment@company.com"
                                        />
                                        <p className="text-[10px] text-zinc-400 px-2 font-medium">
                                            The central nervous system for candidate intake. Ensure IMAP is enabled.
                                        </p>
                                    </div>

                                    <div className="col-span-2 space-y-3">
                                        <label className="text-[9px] font-black uppercase tracking-widest text-zinc-400 ml-1 flex items-center justify-between">
                                            App Password
                                            <a href="https://myaccount.google.com/apppasswords" target="_blank" className="text-zinc-600 hover:text-zinc-900 hover:underline flex items-center gap-1 transition-colors">
                                                Generate <LayoutGrid className="w-3 h-3" />
                                            </a>
                                        </label>
                                        <div className="relative">
                                            <input
                                                type={showPassword ? "text" : "password"}
                                                value={emailSettings.appPassword}
                                                onChange={(e) => setEmailSettings({ ...emailSettings, appPassword: e.target.value })}
                                                className="w-full p-4 rounded-xl border font-bold shadow-sm transition-all outline-none pr-12"
                                                style={{ backgroundColor: 'var(--surface)', color: 'var(--text)', borderColor: !emailSettings.hasPassword && !emailSettings.appPassword && error ? '#fca5a5' : 'var(--surface-border)' }}
                                                placeholder={emailSettings.hasPassword ? "••••••••••••••••" : "Enter 16-digit App Password"}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword(!showPassword)}
                                                className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 transition-colors"
                                            >
                                                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                            </button>
                                        </div>
                                    </div>

                                    {/* TARGET JOB SECTION */}
                                    <div className="col-span-2 space-y-3">
                                        <label className="text-[9px] font-black uppercase tracking-widest text-zinc-400 ml-1 flex items-center gap-2">
                                            <Target className="w-3 h-3 text-indigo-500" />
                                            Target Campaign (Optional)
                                        </label>
                                        <div className="relative">
                                            <select
                                                value={emailSettings.targetJobId || ''}
                                                onChange={(e) => setEmailSettings({ ...emailSettings, targetJobId: e.target.value || null })}
                                                className="w-full p-4 rounded-xl border font-bold shadow-sm focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/5 outline-none appearance-none"
                                                style={{ backgroundColor: 'var(--surface)', color: 'var(--text)', borderColor: 'var(--surface-border)' }}
                                            >
                                                <option value="">Auto-Detect via AI (Default)</option>
                                                {activeJobs.map(job => (
                                                    <option key={job._id} value={job._id}>
                                                        {job.title}
                                                    </option>
                                                ))}
                                            </select>
                                            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none opacity-50">
                                                <Filter className="w-4 h-4" />
                                            </div>
                                        </div>
                                        <p className="text-[10px] text-zinc-400 px-2 font-medium">
                                            Select a specific job to force all incoming CVs to be evaluated against it.
                                            Leave empty to let AI match candidates to the best fitting job.
                                        </p>
                                    </div>

                                    <div className="md:col-span-1 space-y-3">
                                        <label className="text-[9px] font-black uppercase tracking-widest text-zinc-400 ml-1">Polling Interval</label>
                                        <div className="relative">
                                            <input
                                                type="number"
                                                min={1}
                                                max={60}
                                                value={emailSettings.pollingInterval}
                                                onChange={(e) => setEmailSettings({ ...emailSettings, pollingInterval: parseInt(e.target.value) || 5 })}
                                                className="w-full p-4 rounded-xl border font-black text-lg shadow-sm focus:border-zinc-400 focus:ring-4 focus:ring-zinc-500/5 outline-none"
                                                style={{ backgroundColor: 'var(--surface)', color: 'var(--text)', borderColor: 'var(--surface-border)' }}
                                            />
                                            <span className="absolute right-6 top-1/2 -translate-y-1/2 text-[10px] font-black text-zinc-300 pointer-events-none tracking-wider">MINUTES</span>
                                        </div>
                                    </div>

                                    <div className="md:col-span-1 space-y-3">
                                        <label className="text-[9px] font-black uppercase tracking-widest text-zinc-400 ml-1">Auto-Add Confidence</label>
                                        <div className="relative">
                                            <input
                                                type="number"
                                                min={0}
                                                max={100}
                                                value={emailSettings.autoAddThreshold}
                                                onChange={(e) => setEmailSettings({ ...emailSettings, autoAddThreshold: parseInt(e.target.value) || 70 })}
                                                className="w-full p-4 rounded-xl border font-black text-lg shadow-sm focus:border-zinc-400 focus:ring-4 focus:ring-zinc-500/5 outline-none"
                                                style={{ backgroundColor: 'var(--surface)', color: 'var(--text)', borderColor: 'var(--surface-border)' }}
                                            />
                                            <span className="absolute right-6 top-1/2 -translate-y-1/2 text-[10px] font-black text-zinc-300 pointer-events-none tracking-wider">% MATCH</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-auto pt-6 border-t border-zinc-100">
                                <button
                                    onClick={handleSaveEmailSettings}
                                    disabled={emailSaving}
                                    className="w-full py-4 rounded-xl bg-zinc-900 text-white font-black uppercase tracking-[0.2em] text-xs hover:bg-black transition-all shadow-xl shadow-zinc-900/20 disabled:opacity-50 flex items-center justify-center gap-3 transform hover:scale-[1.01] active:scale-95"
                                >
                                    {emailSaving && <RefreshCw className="w-4 h-4 animate-spin" />}
                                    {emailSaving ? 'Securing Connection...' : 'Update Neural Link'}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* SECURITY TAB */}
                    {activeTab === 'security' && (
                        <div className="h-full flex flex-col justify-center items-center animate-fadeIn text-center space-y-8 p-10 bg-rose-50/30 rounded-2xl border border-rose-100/50 dashed border-2">
                            <div className="w-20 h-20 rounded-full flex items-center justify-center text-rose-500 mb-2 shadow-xl shadow-rose-500/10 ring-1 ring-rose-100" style={{ backgroundColor: 'var(--surface)' }}>
                                <LogOut className="w-8 h-8 ml-1" />
                            </div>
                            <div>
                                <h3 className="text-lg font-black uppercase tracking-tight text-zinc-900">Emergency Protocol</h3>
                                <p className="text-xs font-medium text-zinc-500 mt-2 max-w-xs mx-auto leading-relaxed">
                                    Terminate all active sessions and flush local credentials. Re-authentication will be mandatory.
                                </p>
                            </div>
                            <button
                                onClick={logout}
                                className="px-8 py-3 rounded-lg bg-rose-500 text-white font-black uppercase tracking-widest text-[10px] hover:bg-rose-600 shadow-lg shadow-rose-500/20 transition-all hover:scale-105"
                            >
                                Terminate Session
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
