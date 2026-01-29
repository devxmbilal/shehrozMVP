'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Eye, EyeOff, User, Briefcase } from 'lucide-react';

export default function CandidateLoginPage() {
    const router = useRouter();
    const [isLogin, setIsLogin] = useState(true);
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        phone: '',
    });

    // Check if already logged in
    useEffect(() => {
        const token = localStorage.getItem('candidateToken');
        if (token) {
            router.push('/portal/dashboard');
        }
    }, [router]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const endpoint = isLogin ? '/api/candidate/login' : '/api/candidate/register';
            const body = isLogin
                ? { email: formData.email, password: formData.password }
                : formData;

            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Authentication failed');
            }

            localStorage.setItem('candidateToken', data.token);
            localStorage.setItem('candidateUser', JSON.stringify(data.user));

            router.push('/portal/dashboard');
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
                <div className="absolute top-1/4 -left-20 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl"></div>
                <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl"></div>
            </div>

            <div className="relative z-10 w-full max-w-md">
                {/* Logo */}
                <div className="text-center mb-12">
                    <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 shadow-2xl shadow-blue-600/30 mb-6">
                        <Briefcase className="w-10 h-10 text-white" />
                    </div>
                    <h1 className="text-4xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>
                        SAHROS <span className="text-blue-600">_CAREERS</span>
                    </h1>
                    <p className="opacity-40 font-black uppercase text-[10px] tracking-[0.3em] mt-3">Candidate Application Portal</p>
                </div>

                {/* Toggle */}
                <div className="flex mb-8 p-1 rounded-xl bg-slate-500/10">
                    <button
                        onClick={() => setIsLogin(true)}
                        className={`flex-1 p-3 rounded-lg font-black uppercase text-[10px] tracking-widest transition-all ${isLogin ? 'bg-blue-600 text-white shadow-lg' : 'opacity-60 hover:opacity-100'}`}
                    >
                        Login
                    </button>
                    <button
                        onClick={() => setIsLogin(false)}
                        className={`flex-1 p-3 rounded-lg font-black uppercase text-[10px] tracking-widest transition-all ${!isLogin ? 'bg-blue-600 text-white shadow-lg' : 'opacity-60 hover:opacity-100'}`}
                    >
                        Register
                    </button>
                </div>

                {/* Form */}
                <div className="card shadow-2xl p-10 border-blue-600/20 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-600 to-purple-600"></div>

                    {error && (
                        <div className="mb-8 p-4 bg-red-600/10 border border-red-600/30 rounded-xl">
                            <p className="text-red-500 text-xs font-bold uppercase tracking-widest">{error}</p>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {!isLogin && (
                            <>
                                <div>
                                    <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Full Name</label>
                                    <input
                                        type="text"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        className="input text-sm font-bold"
                                        placeholder="John Doe"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Phone Number</label>
                                    <input
                                        type="tel"
                                        value={formData.phone}
                                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                        className="input text-sm font-bold"
                                        placeholder="+1 234 567 8900"
                                    />
                                </div>
                            </>
                        )}

                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Email Address</label>
                            <input
                                type="email"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                className="input text-sm font-bold"
                                placeholder="you@example.com"
                                required
                            />
                        </div>

                        <div>
                            <label className="input-label text-[9px] tracking-[0.3em] opacity-40">Password</label>
                            <div className="relative">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    className="input text-sm font-bold pr-12"
                                    placeholder="••••••••"
                                    required
                                    minLength={6}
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
                            className="w-full p-4 rounded-2xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-black uppercase text-[10px] tracking-[0.3em] shadow-2xl shadow-blue-600/30 hover:shadow-blue-600/50 hover:scale-[1.02] transition-all disabled:opacity-50"
                        >
                            {loading ? 'Please wait...' : isLogin ? 'Access Portal' : 'Create Account'}
                        </button>
                    </form>

                    <div className="mt-8 pt-8 border-t border-slate-500/10 text-center">
                        <Link href="/login" className="text-[10px] font-black uppercase tracking-widest opacity-30 hover:opacity-100 hover:text-blue-600 transition-all">
                            ← Recruiter Login
                        </Link>
                    </div>
                </div>

                <p className="text-center mt-8 text-[9px] font-black uppercase tracking-[0.3em] opacity-20">
                    Track your applications // Attend interviews
                </p>
            </div>
        </div>
    );
}
