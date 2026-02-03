'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Eye, EyeOff, Shield } from 'lucide-react';
import { API_URL } from '@/lib/api';

export default function SuperAdminLoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    // Check if already logged in as super admin
    useEffect(() => {
        const token = localStorage.getItem('superAdminToken');
        const user = localStorage.getItem('superAdminUser');
        if (token && user) {
            const userData = JSON.parse(user);
            if (userData.role === 'SUPER_ADMIN') {
                router.push('/super-admin/dashboard');
            }
        }
    }, [router]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const res = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Login failed');
            }

            // Check if user is SUPER_ADMIN
            if (data.user.role !== 'SUPER_ADMIN') {
                throw new Error('Access denied. Super Admin credentials required.');
            }

            // Store separately from regular login - only essential fields to avoid quota error
            localStorage.setItem('superAdminToken', data.token);
            localStorage.setItem('superAdminUser', JSON.stringify({
                _id: data.user._id,
                name: data.user.name,
                email: data.user.email,
                role: data.user.role
            }));

            router.push('/super-admin/dashboard');
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden" style={{ background: 'var(--background)' }}>
            {/* Background effects */}
            <div className="absolute inset-0 overflow-hidden">
                <div className="absolute top-1/4 -left-20 w-96 h-96 bg-red-600/10 rounded-full blur-3xl"></div>
                <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-orange-600/10 rounded-full blur-3xl"></div>
            </div>

            <div className="relative z-10 w-full max-w-md">
                {/* Logo */}
                <div className="text-center mb-12">
                    <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-red-600 to-orange-600 shadow-2xl shadow-red-600/30 mb-6">
                        <Shield className="w-10 h-10 text-white" />
                    </div>
                    <h1 className="text-4xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>
                        SAHROS <span className="text-red-600">_COMMAND</span>
                    </h1>
                    <p className="opacity-40 font-black uppercase text-[10px] tracking-[0.3em] mt-3">Super Admin Terminal Access</p>
                </div>

                {/* Login Form */}
                <div className="card shadow-2xl p-10 border-red-600/20 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-600 to-orange-600"></div>

                    {error && (
                        <div className="mb-8 p-4 bg-red-600/10 border border-red-600/30 rounded-xl">
                            <p className="text-red-500 text-xs font-bold uppercase tracking-widest">{error}</p>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-8">
                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Authorization Email</label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="input text-sm font-bold"
                                placeholder="super@sahros.com"
                                required
                            />
                        </div>

                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Security Passphrase</label>
                            <div className="relative">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="input text-sm font-bold pr-12"
                                    placeholder="••••••••••••"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 opacity-40 hover:opacity-100 transition-opacity"
                                >
                                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full p-4 rounded-2xl bg-gradient-to-r from-red-600 to-orange-600 text-white font-black uppercase text-[10px] tracking-[0.3em] shadow-2xl shadow-red-600/30 hover:shadow-red-600/50 hover:scale-[1.02] transition-all disabled:opacity-50"
                        >
                            {loading ? 'AUTHENTICATING...' : 'INITIATE COMMAND ACCESS'}
                        </button>
                    </form>

                    <div className="mt-8 pt-8 border-t border-slate-500/10 text-center">
                        <Link href="/login" className="text-[10px] font-black uppercase tracking-widest opacity-30 hover:opacity-100 hover:text-blue-600 transition-all">
                            ← Return to Standard Portal
                        </Link>
                    </div>
                </div>

                <p className="text-center mt-8 text-[9px] font-black uppercase tracking-[0.3em] opacity-20">
                    Restricted Access // Level 5 Clearance Required
                </p>
            </div>
        </div>
    );
}
