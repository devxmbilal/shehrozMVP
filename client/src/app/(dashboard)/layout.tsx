'use client';

import { ReactNode, useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import AIChatWidget from '@/components/AIChatWidget';
import { UserRole } from '@/types';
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
    Brain
} from 'lucide-react';

interface SidebarItem {
    name: string;
    href: string;
    icon: any;
    minRole?: UserRole; // Minimum role required to see this item
}

const allSidebarItems: SidebarItem[] = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Jobs', href: '/jobs', icon: Briefcase },
    { name: 'Candidates', href: '/candidates', icon: Users },
    { name: 'Interviews', href: '/interviews', icon: MessageSquare },
    { name: 'Reports', href: '/reports', icon: BarChart2, minRole: 'HR' },
    { name: 'Activity Logs', href: '/activity-logs', icon: Activity, minRole: 'ADMIN' },
    { name: 'User Management', href: '/users', icon: UserCog, minRole: 'ADMIN' },
    { name: 'Skill Assessment', href: '/assessment', icon: Brain }, // Visible to all
    { name: 'Settings', href: '/settings', icon: Settings },
];

const ROLE_HIERARCHY: UserRole[] = ['USER', 'HR', 'ADMIN', 'SUPER_ADMIN'];

const hasMinRole = (userRole: UserRole | undefined, minRole: UserRole): boolean => {
    if (!userRole) return false;
    return ROLE_HIERARCHY.indexOf(userRole) >= ROLE_HIERARCHY.indexOf(minRole);
};

const roleLabels: Record<UserRole, string> = {
    SUPER_ADMIN: 'Super Admin',
    ADMIN: 'Admin',
    HR: 'HR Manager',
    USER: 'User',
};

export default function DashboardLayout({ children }: { children: ReactNode }) {
    const { user, logout } = useAuth();
    const pathname = usePathname();

    const sidebarItems = useMemo(() => {
        return allSidebarItems.filter(item => {
            if (!item.minRole) return true;
            return hasMinRole(user?.role, item.minRole);
        });
    }, [user?.role]);

    return (
        <div className="min-h-screen bg-slate-900 flex">
            {/* Sidebar */}
            <aside className="w-64 bg-slate-800/50 backdrop-blur-sm border-r border-slate-700/50 flex flex-col">
                {/* Logo */}
                <div className="p-6 border-b border-slate-700/50">
                    <h1 className="text-2xl font-bold gradient-text flex items-center gap-2">
                        <Briefcase className="w-8 h-8 text-blue-500" />
                        SAHROS
                    </h1>
                    <p className="text-xs text-slate-400 mt-1">{user?.company?.name || 'Company'}</p>
                </div>

                {/* Navigation */}
                <nav className="flex-1 p-4 space-y-1">
                    {sidebarItems.map((item) => {
                        const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${isActive
                                    ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                                    : 'text-slate-300 hover:bg-slate-700/50'
                                    }`}
                            >
                                <Icon className="w-5 h-5" />
                                <span className="font-medium">{item.name}</span>
                            </Link>
                        );
                    })}
                </nav>

                {/* User Section */}
                <div className="p-4 border-t border-slate-700/50">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold">
                            {user?.name?.charAt(0) || 'U'}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="font-medium text-white truncate">{user?.name}</p>
                            <p className="text-xs text-slate-400 truncate flex items-center gap-1">
                                {user?.role === 'SUPER_ADMIN' && <Shield className="w-3 h-3" />}
                                {roleLabels[user?.role || 'USER']}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={logout}
                        className="btn btn-ghost w-full justify-center text-red-400 hover:bg-red-500/10 flex items-center gap-2"
                    >
                        <LogOut className="w-4 h-4" />
                        Logout
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-auto">
                <div className="p-8">{children}</div>
            </main>

            {/* AI Chat Widget */}
            <AIChatWidget />
        </div>
    );
}
