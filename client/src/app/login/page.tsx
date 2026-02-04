'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import PublicHeader from '@/components/PublicHeader';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = await login(email, password);

      if (user.role === 'CANDIDATE') {
        // Sync with candidate portal storage
        localStorage.setItem('candidateToken', localStorage.getItem('token') || '');
        localStorage.setItem('candidateUser', JSON.stringify(user));
        router.push('/portal/dashboard');
      } else {
        router.push('/dashboard');
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PublicHeader />
      <div className="min-h-screen flex items-center justify-center p-4 pt-24 transition-colors duration-500"
        style={{ background: 'var(--background)' }}>
        <div className="w-full max-w-md animate-fadeIn">
          {/* Logo */}
          <div className="text-center mb-10">
            <h1 className="text-5xl font-black gradient-text mb-3 tracking-tighter">SAHROS</h1>
            <p className="opacity-50 font-bold uppercase text-[10px] tracking-[0.3em]">AI-Powered Vetting Intelligence</p>
          </div>

          {/* Login Card */}
          <div className="card shadow-2xl border-none p-10 relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-blue-600 shadow-[0_0_20px_rgba(59,130,246,0.5)]"></div>

            <h2 className="text-3xl font-black mb-2 uppercase tracking-tight" style={{ color: 'var(--text)' }}>Welcome</h2>
            <p className="opacity-40 text-xs font-bold mb-8 uppercase tracking-widest">Sign in to your recruiter workspace</p>

            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-500 px-4 py-4 rounded-xl mb-6 text-xs font-bold uppercase tracking-widest animate-shake">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="input-label ml-1">Work Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input py-4 font-bold border-none"
                  placeholder="you@company.com"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="input-label ml-1">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input py-4 font-bold border-none"
                  placeholder="••••••••"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary w-full justify-center py-4 text-xs font-black uppercase tracking-[0.2em] shadow-xl shadow-blue-600/20 group-hover:scale-[1.01] transition-transform"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="animate-spin text-lg">⟳</span>
                    Authenticating
                  </span>
                ) : (
                  'Confirm Identity'
                )}
              </button>
            </form>

            <p className="text-center mt-10 text-[10px] font-black uppercase tracking-widest opacity-40">
              New to Sahros?{' '}
              <Link href="/register" className="text-blue-500 hover:text-blue-600 border-b-2 border-blue-500/20">
                Create Organization
              </Link>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
