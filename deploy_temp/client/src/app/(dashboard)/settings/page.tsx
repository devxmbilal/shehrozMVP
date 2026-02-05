'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import api, { companyApi } from '@/lib/api';
import {
    Mail, Check, AlertCircle, RefreshCw, Eye, EyeOff,
    User, Palette, Shield, LogOut, ChevronRight, LayoutGrid, Target, Filter,
    Sparkles, Zap, Lock, Settings, Globe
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
        { id: 'profile' as TabType, label: 'Identity & Access', icon: User, description: 'Personal account details', gradient: 'from-violet-500 to-purple-600' },
        { id: 'branding' as TabType, label: 'Brand Aesthetics', icon: Palette, description: 'Visual identity & logos', adminOnly: true, gradient: 'from-pink-500 to-rose-600' },
        { id: 'email' as TabType, label: 'Email Neural Net', icon: Mail, description: 'AI Agent configuration', adminOnly: true, gradient: 'from-cyan-500 to-blue-600' },
        { id: 'security' as TabType, label: 'Security Protocols', icon: Shield, description: 'Session management', gradient: 'from-orange-500 to-red-600' },
    ];

    const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';

    return (
        <div className="flex h-[calc(100vh-100px)] gap-8 max-w-7xl mx-auto p-6 animate-fadeIn">
            {/* Sidebar */}
            <div className="w-1/4 min-w-[300px] space-y-6">
                {/* Header with Gradient */}
                <div className="mb-8 pl-2">
                    <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-lg shadow-violet-500/30">
                            <Settings className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-black uppercase tracking-tight bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
                                Control Center
                            </h1>
                        </div>
                    </div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-2 flex items-center gap-2">
                        <Sparkles className="w-3 h-3" />
                        System Configuration v2.0
                    </p>
                </div>

                {/* Navigation Tabs */}
                <div className="space-y-2">
                    {tabs.map((tab) => {
                        if (tab.adminOnly && !isAdmin) return null;
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`w-full p-4 rounded-2xl flex items-center gap-4 transition-all duration-300 group relative overflow-hidden ${isActive
                                        ? 'shadow-xl transform scale-[1.02]'
                                        : 'hover:bg-slate-100/50 dark:hover:bg-slate-800/50'
                                    }`}
                                style={{
                                    background: isActive
                                        ? `linear-gradient(135deg, var(--tw-gradient-stops))`
                                        : 'transparent',
                                }}
                            >
                                {/* Gradient background for active state */}
                                {isActive && (
                                    <div className={`absolute inset-0 bg-gradient-to-r ${tab.gradient} opacity-100`}></div>
                                )}

                                <div className={`relative z-10 p-2.5 rounded-xl transition-all ${isActive
                                        ? 'bg-white/20 backdrop-blur-sm'
                                        : 'bg-slate-100 dark:bg-slate-800'
                                    }`}>
                                    <tab.icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                                </div>
                                <div className="text-left flex-1 relative z-10">
                                    <p className={`text-xs font-black uppercase tracking-wider ${isActive ? 'text-white' : 'text-slate-700 dark:text-slate-300'
                                        }`}>
                                        {tab.label}
                                    </p>
                                    <p className={`text-[10px] font-medium leading-none mt-1 ${isActive ? 'text-white/70' : 'text-slate-400'
                                        }`}>
                                        {tab.description}
                                    </p>
                                </div>
                                {isActive && <ChevronRight className="w-4 h-4 text-white/70 relative z-10" />}
                            </button>
                        );
                    })}
                </div>

                {/* User Info Card */}
                <div className="mt-8 p-4 rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 border border-slate-200/50 dark:border-slate-700/50">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white font-black text-sm shadow-lg shadow-emerald-500/30">
                            {user?.name?.[0]?.toUpperCase() || 'U'}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-slate-800 dark:text-white truncate">{user?.name}</p>
                            <p className="text-[10px] font-medium text-slate-400 flex items-center gap-1">
                                <Globe className="w-3 h-3" />
                                {user?.company?.name || 'Organization'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 rounded-3xl border shadow-2xl overflow-hidden flex flex-col relative bg-white dark:bg-slate-900" style={{ borderColor: 'rgba(148, 163, 184, 0.2)' }}>
                {/* Decorative gradient orbs */}
                <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-violet-500/10 to-purple-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
                <div className="absolute bottom-0 left-0 w-64 h-64 bg-gradient-to-tr from-cyan-500/10 to-blue-500/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 pointer-events-none"></div>

                {/* Status Messages */}
                {(message || error) && (
                    <div className="absolute top-6 right-6 z-50 animate-fadeIn">
                        <div className={`px-6 py-4 rounded-2xl flex items-center gap-3 shadow-2xl backdrop-blur-xl border ${message
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600'
                            : 'bg-rose-500/10 border-rose-500/30 text-rose-600'
                            }`}>
                            <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${message ? 'bg-emerald-500' : 'bg-rose-500'}`}>
                                {message ? <Check className="w-4 h-4 text-white" /> : <AlertCircle className="w-4 h-4 text-white" />}
                            </div>
                            <span className="text-sm font-bold">
                                {message || error}
                            </span>
                        </div>
                    </div>
                )}

                <div className="flex-1 p-10 overflow-y-auto relative z-10">
                    {/* Header for Content */}
                    <div className="mb-10 flex items-end justify-between pb-8 border-b border-slate-200/50 dark:border-slate-700/50">
                        <div className="flex items-center gap-4">
                            <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${tabs.find(t => t.id === activeTab)?.gradient} flex items-center justify-center shadow-xl`}>
                                {tabs.find(t => t.id === activeTab)?.icon && (() => {
                                    const Icon = tabs.find(t => t.id === activeTab)?.icon!;
                                    return <Icon className="w-7 h-7 text-white" />;
                                })()}
                            </div>
                            <div>
                                <h2 className="text-2xl font-black uppercase tracking-tight text-slate-800 dark:text-white">
                                    {tabs.find(t => t.id === activeTab)?.label}
                                </h2>
                                <p className="text-sm font-medium text-slate-400 mt-1">
                                    {tabs.find(t => t.id === activeTab)?.description}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* PROFILE TAB */}
                    {activeTab === 'profile' && (
                        <div className="space-y-8 animate-fadeIn max-w-2xl">
                            <div className="grid grid-cols-2 gap-6">
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                                        <User className="w-3 h-3" />
                                        Operator Name
                                    </label>
                                    <div className="p-5 rounded-2xl font-bold bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 border border-slate-200/50 dark:border-slate-700/50 text-slate-800 dark:text-white">
                                        {user?.name}
                                    </div>
                                </div>
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                                        <Shield className="w-3 h-3" />
                                        Access Protocol
                                    </label>
                                    <div className="p-5 rounded-2xl font-bold flex items-center gap-3 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 border border-slate-200/50 dark:border-slate-700/50">
                                        <span className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider ${user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN'
                                                ? 'bg-gradient-to-r from-violet-500 to-purple-600 text-white'
                                                : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                                            }`}>
                                            {user?.role}
                                        </span>
                                    </div>
                                </div>
                                <div className="col-span-2 space-y-3">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                                        <Mail className="w-3 h-3" />
                                        Authentication Email
                                    </label>
                                    <div className="p-5 rounded-2xl font-bold bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 border border-slate-200/50 dark:border-slate-700/50 text-slate-800 dark:text-white flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center">
                                            <Mail className="w-4 h-4 text-white" />
                                        </div>
                                        {user?.email}
                                    </div>
                                </div>
                            </div>

                            {/* Company Info */}
                            {user?.company && (
                                <div className="p-6 rounded-2xl bg-gradient-to-br from-violet-50 to-purple-50 dark:from-violet-900/20 dark:to-purple-900/20 border border-violet-200/50 dark:border-violet-700/30 mt-8">
                                    <div className="flex items-center gap-4">
                                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white font-black text-xl shadow-xl shadow-violet-500/30">
                                            {user.company.name?.[0]?.toUpperCase()}
                                        </div>
                                        <div>
                                            <p className="text-lg font-black text-violet-900 dark:text-violet-100">{user.company.name}</p>
                                            <p className="text-xs font-medium text-violet-500 flex items-center gap-2 mt-1">
                                                <Zap className="w-3 h-3" />
                                                Active Organization
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* BRANDING TAB */}
                    {activeTab === 'branding' && isAdmin && (
                        <div className="space-y-10 animate-fadeIn max-w-3xl">
                            {/* Logo Section */}
                            <div className="flex gap-8 items-start p-8 rounded-3xl bg-gradient-to-br from-slate-50 to-slate-100/50 dark:from-slate-800 dark:to-slate-900 border border-slate-200/50 dark:border-slate-700/50">
                                <div className="w-32 h-32 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-center p-4 shadow-inner shrink-0 group relative overflow-hidden bg-white dark:bg-slate-800">
                                    {user?.company?.logo ? (
                                        <img src={user.company.logo} alt="Logo" className="w-full h-full object-contain" />
                                    ) : (
                                        <span className="text-5xl font-black bg-gradient-to-br from-pink-500 to-rose-600 bg-clip-text text-transparent">{branding.name?.[0]}</span>
                                    )}
                                    <div className="absolute inset-0 bg-gradient-to-br from-pink-500 to-rose-600 opacity-0 group-hover:opacity-90 transition-opacity flex items-center justify-center">
                                        <Palette className="text-white w-8 h-8" />
                                    </div>
                                </div>
                                <div className="flex-1 space-y-4">
                                    <div>
                                        <h3 className="text-lg font-black uppercase tracking-tight text-slate-800 dark:text-white flex items-center gap-2">
                                            <Sparkles className="w-4 h-4 text-pink-500" />
                                            Corporate Signature
                                        </h3>
                                        <p className="text-xs text-slate-500 mt-2 font-medium">Accepts SVG, PNG, JPG (Max 2MB). Your logo appears across all candidate-facing materials.</p>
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
                                        <label htmlFor="logo-upload" className="btn bg-gradient-to-r from-pink-500 to-rose-600 text-white text-xs font-bold uppercase tracking-widest py-3.5 px-8 rounded-xl cursor-pointer hover:shadow-xl hover:shadow-pink-500/30 transition-all hover:scale-105">
                                            Upload Asset
                                        </label>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-8">
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Primary Color DNA</label>
                                    <div className="flex items-center gap-4 group p-3 pr-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/50 dark:border-slate-700/50 shadow-sm">
                                        <div className="w-14 h-14 rounded-xl relative overflow-hidden cursor-pointer shadow-lg" style={{ backgroundColor: branding.primaryColor }}>
                                            <input
                                                type="color"
                                                value={branding.primaryColor}
                                                onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })}
                                                className="absolute inset-0 w-[150%] h-[150%] -top-1/4 -left-1/4 cursor-pointer p-0 border-none opacity-0"
                                            />
                                        </div>
                                        <input
                                            type="text"
                                            value={branding.primaryColor}
                                            onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })}
                                            className="bg-transparent font-mono text-sm font-bold text-slate-600 dark:text-slate-300 focus:text-slate-900 outline-none w-full uppercase"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Accent Frequency</label>
                                    <div className="flex items-center gap-4 group p-3 pr-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/50 dark:border-slate-700/50 shadow-sm">
                                        <div className="w-14 h-14 rounded-xl relative overflow-hidden cursor-pointer shadow-lg" style={{ backgroundColor: branding.secondaryColor }}>
                                            <input
                                                type="color"
                                                value={branding.secondaryColor}
                                                onChange={(e) => setBranding({ ...branding, secondaryColor: e.target.value })}
                                                className="absolute inset-0 w-[150%] h-[150%] -top-1/4 -left-1/4 cursor-pointer p-0 border-none opacity-0"
                                            />
                                        </div>
                                        <input
                                            type="text"
                                            value={branding.secondaryColor}
                                            onChange={(e) => setBranding({ ...branding, secondaryColor: e.target.value })}
                                            className="bg-transparent font-mono text-sm font-bold text-slate-600 dark:text-slate-300 focus:text-slate-900 outline-none w-full uppercase"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="pt-6">
                                <button
                                    onClick={handleSaveBranding}
                                    disabled={saving}
                                    className="w-full py-5 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-600 text-white font-black uppercase tracking-[0.2em] text-xs hover:shadow-2xl hover:shadow-pink-500/30 transition-all disabled:opacity-50 flex items-center justify-center gap-3 hover:scale-[1.02]"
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
                            <div className="p-8 rounded-3xl bg-gradient-to-br from-slate-50 to-slate-100/50 dark:from-slate-800 dark:to-slate-900 border border-slate-200/50 dark:border-slate-700/50">
                                <div className="grid grid-cols-2 gap-x-8 gap-y-8">
                                    <div className="col-span-2 space-y-3">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center justify-between">
                                            <span className="flex items-center gap-2">
                                                <Mail className="w-3 h-3 text-cyan-500" />
                                                Gmail Address
                                            </span>
                                            <span className="text-rose-500 font-bold">*REQUIRED</span>
                                        </label>
                                        <input
                                            type="email"
                                            value={emailSettings.email}
                                            onChange={(e) => setEmailSettings({ ...emailSettings, email: e.target.value })}
                                            className="w-full p-5 rounded-2xl border-2 font-bold shadow-sm transition-all outline-none bg-white dark:bg-slate-800 text-slate-800 dark:text-white focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10"
                                            style={{ borderColor: !emailSettings.email && error ? '#f87171' : 'rgba(148, 163, 184, 0.2)' }}
                                            placeholder="recruitment@company.com"
                                        />
                                        <p className="text-xs text-slate-400 px-2 font-medium">
                                            The central nervous system for candidate intake. Ensure IMAP is enabled.
                                        </p>
                                    </div>

                                    <div className="col-span-2 space-y-3">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center justify-between">
                                            <span className="flex items-center gap-2">
                                                <Lock className="w-3 h-3 text-cyan-500" />
                                                App Password
                                            </span>
                                            <a href="https://myaccount.google.com/apppasswords" target="_blank" className="text-cyan-600 hover:text-cyan-700 hover:underline flex items-center gap-1 transition-colors">
                                                Generate <LayoutGrid className="w-3 h-3" />
                                            </a>
                                        </label>
                                        <div className="relative">
                                            <input
                                                type={showPassword ? "text" : "password"}
                                                value={emailSettings.appPassword}
                                                onChange={(e) => setEmailSettings({ ...emailSettings, appPassword: e.target.value })}
                                                className="w-full p-5 rounded-2xl border-2 font-bold shadow-sm transition-all outline-none pr-14 bg-white dark:bg-slate-800 text-slate-800 dark:text-white focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10"
                                                style={{ borderColor: !emailSettings.hasPassword && !emailSettings.appPassword && error ? '#f87171' : 'rgba(148, 163, 184, 0.2)' }}
                                                placeholder={emailSettings.hasPassword ? "••••••••••••••••" : "Enter 16-digit App Password"}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword(!showPassword)}
                                                className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-2"
                                            >
                                                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                            </button>
                                        </div>
                                    </div>

                                    {/* TARGET JOB SECTION */}
                                    <div className="col-span-2 space-y-3">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                                            <Target className="w-3 h-3 text-indigo-500" />
                                            Target Campaign (Optional)
                                        </label>
                                        <div className="relative">
                                            <select
                                                value={emailSettings.targetJobId || ''}
                                                onChange={(e) => setEmailSettings({ ...emailSettings, targetJobId: e.target.value || null })}
                                                className="w-full p-5 rounded-2xl border-2 font-bold shadow-sm focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none appearance-none bg-white dark:bg-slate-800 text-slate-800 dark:text-white"
                                                style={{ borderColor: 'rgba(148, 163, 184, 0.2)' }}
                                            >
                                                <option value="">Auto-Detect via AI (Default)</option>
                                                {activeJobs.map(job => (
                                                    <option key={job._id} value={job._id}>
                                                        {job.title}
                                                    </option>
                                                ))}
                                            </select>
                                            <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none">
                                                <Filter className="w-5 h-5 text-slate-400" />
                                            </div>
                                        </div>
                                        <p className="text-xs text-slate-400 px-2 font-medium">
                                            Select a specific job to force all incoming CVs to be evaluated against it.
                                        </p>
                                    </div>

                                    <div className="md:col-span-1 space-y-3">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Polling Interval</label>
                                        <div className="relative">
                                            <input
                                                type="number"
                                                min={1}
                                                max={60}
                                                value={emailSettings.pollingInterval}
                                                onChange={(e) => setEmailSettings({ ...emailSettings, pollingInterval: parseInt(e.target.value) || 5 })}
                                                className="w-full p-5 rounded-2xl border-2 font-black text-xl shadow-sm focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 outline-none bg-white dark:bg-slate-800 text-slate-800 dark:text-white"
                                                style={{ borderColor: 'rgba(148, 163, 184, 0.2)' }}
                                            />
                                            <span className="absolute right-5 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-400 pointer-events-none tracking-widest">MINUTES</span>
                                        </div>
                                    </div>

                                    <div className="md:col-span-1 space-y-3">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Auto-Add Confidence</label>
                                        <div className="relative">
                                            <input
                                                type="number"
                                                min={0}
                                                max={100}
                                                value={emailSettings.autoAddThreshold}
                                                onChange={(e) => setEmailSettings({ ...emailSettings, autoAddThreshold: parseInt(e.target.value) || 70 })}
                                                className="w-full p-5 rounded-2xl border-2 font-black text-xl shadow-sm focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 outline-none bg-white dark:bg-slate-800 text-slate-800 dark:text-white"
                                                style={{ borderColor: 'rgba(148, 163, 184, 0.2)' }}
                                            />
                                            <span className="absolute right-5 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-400 pointer-events-none tracking-widest">% MATCH</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-auto pt-6">
                                <button
                                    onClick={handleSaveEmailSettings}
                                    disabled={emailSaving}
                                    className="w-full py-5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-black uppercase tracking-[0.2em] text-xs hover:shadow-2xl hover:shadow-cyan-500/30 transition-all disabled:opacity-50 flex items-center justify-center gap-3 hover:scale-[1.02]"
                                >
                                    {emailSaving && <RefreshCw className="w-4 h-4 animate-spin" />}
                                    {emailSaving ? 'Securing Connection...' : 'Update Neural Link'}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* SECURITY TAB */}
                    {activeTab === 'security' && (
                        <div className="h-full flex flex-col justify-center items-center animate-fadeIn text-center space-y-8 p-10">
                            <div className="p-10 rounded-3xl bg-gradient-to-br from-rose-50 to-orange-50 dark:from-rose-900/20 dark:to-orange-900/20 border-2 border-dashed border-rose-200 dark:border-rose-800/50 max-w-md">
                                <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center text-white mb-6 shadow-2xl shadow-red-500/30 mx-auto">
                                    <LogOut className="w-10 h-10 ml-1" />
                                </div>
                                <div>
                                    <h3 className="text-xl font-black uppercase tracking-tight text-slate-800 dark:text-white">Emergency Protocol</h3>
                                    <p className="text-sm font-medium text-slate-500 mt-3 leading-relaxed">
                                        Terminate all active sessions and flush local credentials. Re-authentication will be mandatory.
                                    </p>
                                </div>
                                <button
                                    onClick={logout}
                                    className="mt-8 px-10 py-4 rounded-2xl bg-gradient-to-r from-orange-500 to-red-600 text-white font-black uppercase tracking-widest text-xs hover:shadow-2xl hover:shadow-red-500/30 transition-all hover:scale-105"
                                >
                                    Terminate Session
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
