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
        <div className="animate-fadeIn max-w-2xl">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-white">Settings</h1>
                <p className="text-slate-400 mt-1">Manage your company settings</p>
            </div>

            {message && (
                <div className={`px-4 py-3 rounded-lg mb-6 ${message.includes('success') ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                    }`}>
                    {message}
                </div>
            )}

            {/* Profile Section */}
            <div className="card mb-6">
                <h2 className="text-xl font-semibold mb-4">Profile</h2>
                <div className="space-y-4">
                    <div>
                        <label className="input-label">Name</label>
                        <input type="text" value={user?.name || ''} className="input" disabled />
                    </div>
                    <div>
                        <label className="input-label">Email</label>
                        <input type="email" value={user?.email || ''} className="input" disabled />
                    </div>
                    <div>
                        <label className="input-label">Role</label>
                        <input type="text" value={user?.role || ''} className="input" disabled />
                    </div>
                </div>
            </div>

            {/* Company Branding (Admin Only) */}
            {user?.role === 'ADMIN' && (
                <div className="card mb-6">
                    <h2 className="text-xl font-semibold mb-4">Company Branding</h2>
                    <div className="space-y-4">
                        <div>
                            <label className="input-label">Company Name</label>
                            <input
                                type="text"
                                value={branding.name}
                                onChange={(e) => setBranding({ ...branding, name: e.target.value })}
                                className="input"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="input-label">Primary Color</label>
                                <div className="flex gap-2">
                                    <input
                                        type="color"
                                        value={branding.primaryColor}
                                        onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })}
                                        className="w-12 h-12 rounded cursor-pointer"
                                    />
                                    <input
                                        type="text"
                                        value={branding.primaryColor}
                                        onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })}
                                        className="input flex-1"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="input-label">Secondary Color</label>
                                <div className="flex gap-2">
                                    <input
                                        type="color"
                                        value={branding.secondaryColor}
                                        onChange={(e) => setBranding({ ...branding, secondaryColor: e.target.value })}
                                        className="w-12 h-12 rounded cursor-pointer"
                                    />
                                    <input
                                        type="text"
                                        value={branding.secondaryColor}
                                        onChange={(e) => setBranding({ ...branding, secondaryColor: e.target.value })}
                                        className="input flex-1"
                                    />
                                </div>
                            </div>
                        </div>
                        <button onClick={handleSave} disabled={saving} className="btn btn-primary">
                            {saving ? 'Saving...' : 'Save Branding'}
                        </button>
                    </div>
                </div>
            )}

            {/* Danger Zone */}
            <div className="card border-red-500/30">
                <h2 className="text-xl font-semibold mb-4 text-red-400">Danger Zone</h2>
                <button onClick={logout} className="btn btn-danger">
                    Logout
                </button>
            </div>
        </div>
    );
}
