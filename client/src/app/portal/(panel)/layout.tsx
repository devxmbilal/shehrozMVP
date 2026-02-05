'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { Briefcase, LayoutDashboard, FileText, Video, Search, User, LogOut, Menu, Moon, Sun } from 'lucide-react';
import { Toaster } from 'react-hot-toast';

interface User {
    _id: string;
    name: string;
    email: string;
    role: string;
}

export default function CandidatePortalLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [theme, setTheme] = useState<'light' | 'dark'>('dark');

    useEffect(() => {
        const token = localStorage.getItem('candidateToken');
        const userData = localStorage.getItem('candidateUser');

        if (!token || !userData) {
            router.push('/portal');
            return;
        }

        const parsed = JSON.parse(userData);
        if (parsed.role !== 'CANDIDATE') {
            localStorage.removeItem('candidateToken');
            localStorage.removeItem('candidateUser');
            router.push('/portal');
            return;
        }

        setUser(parsed);
        setLoading(false);

        // Load theme
        const savedTheme = localStorage.getItem('candidateTheme') as 'light' | 'dark' | null;
        if (savedTheme) {
            setTheme(savedTheme);
            document.documentElement.setAttribute('data-theme', savedTheme);
        }
    }, [router]);

    const toggleTheme = () => {
        const newTheme = theme === 'dark' ? 'light' : 'dark';
        setTheme(newTheme);
        localStorage.setItem('candidateTheme', newTheme);
        document.documentElement.setAttribute('data-theme', newTheme);
    };

    const handleLogout = () => {
        localStorage.removeItem('candidateToken');
        localStorage.removeItem('candidateUser');
        router.push('/portal');
    };

    const navItems = [
        { href: '/portal/dashboard', icon: LayoutDashboard, label: 'Performance Hub' },
        { href: '/portal/interviews', icon: Video, label: 'My Interviews' },
        { href: '/portal/profile', icon: User, label: 'My Profile' },
    ];

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--background)' }}>
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="flex h-screen overflow-hidden transition-colors duration-300" style={{ background: 'var(--background)' }}>
            {/* Mobile sidebar overlay */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`fixed lg:static inset-y-0 left-0 z-50 w-72 transform transition-transform duration-300 lg:transform-none ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
                style={{ background: 'var(--sidebar)', borderRight: '1px solid var(--surface-border)' }}
            >
                <div className="flex flex-col h-full">
                    {/* Logo */}
                    <div className="p-6 border-b" style={{ borderColor: 'var(--surface-border)' }}>
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-600/20">
                                <Briefcase className="w-6 h-6 text-white" />
                            </div>
                            <div>
                                <h1 className="text-lg font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>
                                    SAHROS <span className="text-blue-600">_CAREERS</span>
                                </h1>
                                <p className="text-[8px] font-black uppercase tracking-[0.2em] opacity-30">Candidate Portal</p>
                            </div>
                        </div>
                    </div>

                    {/* Navigation */}
                    <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
                        {navItems.map((item) => {
                            const isActive = pathname === item.href;
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setSidebarOpen(false)}
                                    className={`flex items-center gap-4 px-4 py-3.5 rounded-xl transition-all font-bold text-[11px] uppercase tracking-widest ${isActive
                                        ? 'bg-blue-600/10 text-blue-600 border border-blue-600/20'
                                        : 'hover:bg-slate-500/10 opacity-60 hover:opacity-100'
                                        }`}
                                >
                                    <item.icon className="w-5 h-5" />
                                    {item.label}
                                </Link>
                            );
                        })}
                    </nav>

                    {/* User section */}
                    <div className="p-4 border-t" style={{ borderColor: 'var(--surface-border)' }}>
                        <div className="p-4 rounded-xl bg-slate-500/5 mb-4">
                            <p className="font-black text-sm" style={{ color: 'var(--text)' }}>{user?.name}</p>
                            <p className="text-[9px] font-bold uppercase tracking-widest opacity-40">{user?.email}</p>
                        </div>

                        <div className="flex gap-2">
                            <button
                                onClick={toggleTheme}
                                className="flex-1 p-3 rounded-xl bg-slate-500/5 hover:bg-slate-500/10 transition-all flex items-center justify-center"
                            >
                                {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                            </button>
                            <button
                                onClick={handleLogout}
                                className="flex-1 p-3 rounded-xl bg-red-600/10 text-red-600 hover:bg-red-600/20 transition-all flex items-center justify-center gap-2"
                            >
                                <LogOut className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                </div>
            </aside>

            {/* Main content */}
            <main className="flex-1 overflow-y-auto">
                {/* Top bar (mobile) */}
                <div className="lg:hidden sticky top-0 z-30 p-4 flex items-center justify-between border-b" style={{ background: 'var(--surface)', borderColor: 'var(--surface-border)' }}>
                    <button
                        onClick={() => setSidebarOpen(true)}
                        className="p-2 rounded-lg hover:bg-slate-500/10"
                    >
                        <Menu className="w-6 h-6" />
                    </button>
                    <div className="flex items-center gap-2">
                        <Briefcase className="w-5 h-5 text-blue-600" />
                        <span className="font-black text-sm uppercase" style={{ color: 'var(--text)' }}>CAREERS</span>
                    </div>
                    <div className="w-10" />
                </div>

                {/* Page content */}
                <div className="p-6 lg:p-10">
                    {children}
                </div>
            </main>

            <Toaster
                position="top-right"
                toastOptions={{
                    duration: 4000,
                    style: {
                        background: 'var(--surface)',
                        color: 'var(--text)',
                        border: '1px solid var(--surface-border)',
                        borderRadius: '12px',
                        fontSize: '14px',
                        fontWeight: '600',
                    },
                    success: { iconTheme: { primary: '#10b981', secondary: 'white' } },
                    error: { iconTheme: { primary: '#ef4444', secondary: 'white' } },
                }}
            />
        </div>
    );
}
