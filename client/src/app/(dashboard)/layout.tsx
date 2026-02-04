'use client';

import { ReactNode, useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import AIChatWidget from '@/components/AIChatWidget';
import { UserRole } from '@/types';
import { Toaster } from 'react-hot-toast';
import {
    LayoutDashboard,
    Briefcase,
    Users,
    UserCog,
    MessageSquare,
    BarChart2,
    Settings,
    LogOut,
    Shield,
    Activity,
    Brain,
    CheckCircle,
    ClipboardCheck,
    Mail
} from 'lucide-react';

interface SidebarItem {
    name: string;
    href: string;
    icon: any;
    minRole?: UserRole; // Minimum role required to see this item
}

const allSidebarItems: SidebarItem[] = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'JD & CV Assessment', href: '/jobs', icon: Briefcase },
    { name: 'Candidate Pipeline', href: '/candidates', icon: Users },
    { name: 'AI Assessment', href: '/assessments', icon: ClipboardCheck, minRole: 'HR' },
    { name: 'Manual Interview', href: '/interviews', icon: MessageSquare },
    { name: 'Email Agent', href: '/email-agent', icon: Mail, minRole: 'ADMIN' },
    { name: 'Reports', href: '/reports', icon: BarChart2, minRole: 'HR' },
    { name: 'Activity Logs', href: '/activity-logs', icon: Activity, minRole: 'ADMIN' },
    { name: 'User Management', href: '/users', icon: UserCog, minRole: 'ADMIN' },
    { name: 'Settings', href: '/settings', icon: Settings },
];

const ROLE_HIERARCHY: UserRole[] = ['CANDIDATE', 'HR', 'ADMIN', 'SUPER_ADMIN'];

const hasMinRole = (userRole: UserRole | undefined, minRole: UserRole): boolean => {
    if (!userRole) return false;
    return ROLE_HIERARCHY.indexOf(userRole) >= ROLE_HIERARCHY.indexOf(minRole);
};

const roleLabels: Record<UserRole, string> = {
    SUPER_ADMIN: 'Super Admin',
    ADMIN: 'Admin',
    HR: 'HR Manager',
    CANDIDATE: 'Candidate',
};

export default function DashboardLayout({ children }: { children: ReactNode }) {
    const { user, loading: authLoading, logout } = useAuth();
    const pathname = usePathname();
    const router = useRouter();
    const [theme, setTheme] = useState<'light' | 'dark'>('dark');

    // Load theme from localStorage
    useEffect(() => {
        const savedTheme = localStorage.getItem('theme') as 'light' | 'dark';
        if (savedTheme) {
            setTheme(savedTheme);
            document.documentElement.setAttribute('data-theme', savedTheme);
        }
    }, []);

    // Redirect to login if not authenticated after loading
    useEffect(() => {
        if (!authLoading && !user) {
            router.push('/login');
        }
    }, [authLoading, user, router]);

    const toggleTheme = () => {
        const newTheme = theme === 'light' ? 'dark' : 'light';
        setTheme(newTheme);
        localStorage.setItem('theme', newTheme);
        document.documentElement.setAttribute('data-theme', newTheme);
    };

    const sidebarItems = useMemo(() => {
        return allSidebarItems.filter(item => {
            if (!item.minRole) return true;
            return hasMinRole(user?.role, item.minRole);
        });
    }, [user?.role]);

    // Show loading while checking auth
    if (authLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--background)' }}>
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
        );
    }

    // Don't render if no user (redirect will happen)
    if (!user) {
        return null;
    }

    return (
        <div className={`min-h-screen flex transition-colors duration-300`}>
            {/* Sidebar */}
            <aside
                style={{ background: 'var(--sidebar)', borderRight: '1px solid var(--surface-border)' }}
                className="w-64 flex flex-col shadow-xl z-20"
            >
                {/* Logo & Theme Toggle */}
                <div className="p-6 border-b" style={{ borderColor: 'var(--surface-border)' }}>
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                            {user?.company?.logo ? (
                                <img src={user.company.logo} alt="Company Logo" className="w-10 h-10 object-contain rounded-lg bg-slate-800/5" />
                            ) : (
                                <Briefcase className="w-8 h-8 text-blue-500" />
                            )}
                            <h1 className="text-2xl font-bold gradient-text leading-none">SAHROS</h1>
                        </div>
                        {/* Theme Toggle Mini */}
                        <button
                            onClick={toggleTheme}
                            className="w-10 h-10 rounded-xl bg-slate-500/10 hover:bg-slate-500/20 flex items-center justify-center transition-all group"
                            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                        >
                            {theme === 'dark' ?
                                <svg className="w-5 h-5 text-yellow-500 group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 9h-1m15.364-6.364l-.707.707M6.343 17.657l-.707.707m12.728 0l-.707-.707M6.343 6.343l-.707-.707M14.25 12a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" /></svg> :
                                <svg className="w-5 h-5 text-blue-600 group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
                            }
                        </button>
                    </div>
                    <p className="text-xs opacity-60 font-semibold tracking-tight uppercase">{user?.company?.name || 'Recruitment Portal'}</p>
                </div>

                {/* Navigation */}
                <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
                    {sidebarItems.map((item) => {
                        const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${isActive
                                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30 font-bold scale-[1.02]'
                                    : 'opacity-60 hover:opacity-100 hover:bg-blue-500/5'
                                    }`}
                            >
                                <Icon className="w-5 h-5" />
                                <span className="text-sm">{item.name}</span>
                            </Link>
                        );
                    })}
                </nav>

                {/* Theme Toggle & User */}
                <div className="p-4 border-t" style={{ borderColor: 'var(--surface-border)' }}>
                    <div className="flex items-center gap-3 mb-4 p-2">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold shadow-md">
                            {user?.name?.charAt(0) || 'U'}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="font-bold text-sm truncate">{user?.name}</p>
                            <p className="text-[10px] opacity-60 truncate flex items-center gap-1 font-bold uppercase tracking-tighter">
                                {user?.role === 'SUPER_ADMIN' && <Shield className="w-3 h-3 text-yellow-500" />}
                                {roleLabels[user?.role || 'CANDIDATE']}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={logout}
                        className="btn btn-ghost w-full justify-center text-red-500 hover:bg-red-500/5 flex items-center gap-2 text-xs font-bold"
                    >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-auto relative">
                <div className="p-8 max-w-7xl mx-auto">{children}</div>
            </main>

            {/* AI Chat Widget */}
            <AIChatWidget />

            {/* Toast Notifications */}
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
                    success: {
                        iconTheme: { primary: '#10b981', secondary: 'white' },
                    },
                    error: {
                        iconTheme: { primary: '#ef4444', secondary: 'white' },
                    },
                }}
            />
        </div>
    );
}
