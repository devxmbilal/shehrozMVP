'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Users, Search, Building2, ChevronLeft, ChevronRight, Mail, Calendar, MoreHorizontal, Power, Trash2, Edit } from 'lucide-react';
import { API_URL } from '@/lib/api';

interface User {
    _id: string;
    name: string;
    email: string;
    role: string;
    isActive: boolean;
    lastLoginAt?: string;
    createdAt: string;
    company?: {
        _id: string;
        name: string;
    };
}

export default function AllUsersPage() {
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('');
    const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    const fetchUsers = async () => {
        try {
            const token = localStorage.getItem('superAdminToken');
            const params = new URLSearchParams({
                page: pagination.page.toString(),
                limit: pagination.limit.toString(),
            });
            if (search) params.set('search', search);
            if (roleFilter) params.set('role', roleFilter);

            const res = await fetch(`${API_URL}/super-admin/users?${params}`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.error || 'Failed to fetch users');
            }

            const data = await res.json();
            setUsers(data.users || []);
            setPagination(prev => ({
                ...prev,
                total: data.total || 0,
                pages: data.pages || 0,
                page: data.page || prev.page
            }));
        } catch (error) {
            console.error('Failed to fetch users:', error);
            setUsers([]);
            setPagination(prev => ({ ...prev, total: 0, pages: 0 }));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, [pagination.page, roleFilter]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setPagination({ ...pagination, page: 1 });
        fetchUsers();
    };

    const toggleUserStatus = async (userId: string) => {
        setActionLoading(userId);
        try {
            const token = localStorage.getItem('superAdminToken');
            const res = await fetch(`${API_URL}/super-admin/users/${userId}/toggle-status`, {
                method: 'PATCH',
                headers: { Authorization: `Bearer ${token}` },
            });
            if (res.ok) {
                setUsers(users.map(u => u._id === userId ? { ...u, isActive: !u.isActive } : u));
            }
        } catch (error) {
            console.error('Toggle status error:', error);
        } finally {
            setActionLoading(null);
        }
    };

    const deleteUser = async (userId: string, userName: string) => {
        if (!confirm(`Are you sure you want to delete user "${userName}"? This action cannot be undone.`)) return;

        setActionLoading(userId);
        try {
            const token = localStorage.getItem('superAdminToken');
            const res = await fetch(`${API_URL}/super-admin/users/${userId}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` },
            });
            if (res.ok) {
                setUsers(users.filter(u => u._id !== userId));
            }
        } catch (error) {
            console.error('Delete user error:', error);
        } finally {
            setActionLoading(null);
        }
    };

    const roleColors: Record<string, string> = {
        ADMIN: 'text-orange-600 bg-orange-600/10',
        HR: 'text-blue-600 bg-blue-600/10',
        CANDIDATE: 'text-purple-600 bg-purple-600/10',
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600"></div>
            </div>
        );
    }

    return (
        <div className="animate-fadeIn max-w-6xl mx-auto">
            {/* Header */}
            <div className="mb-12">
                <h1 className="text-5xl font-black uppercase tracking-tighter" style={{ color: 'var(--text)' }}>
                    All <span className="text-red-600">Users</span>
                </h1>
                <p className="opacity-40 mt-2 font-black uppercase text-[10px] tracking-[0.3em]">Platform-wide user management</p>
            </div>

            {/* Filters */}
            <div className="card shadow-xl p-6 mb-8 border-none bg-slate-500/[0.02]">
                <form onSubmit={handleSearch} className="flex flex-wrap gap-4">
                    <div className="flex-1 min-w-[200px]">
                        <div className="relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 opacity-40" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search by name or email..."
                                className="input pl-12"
                            />
                        </div>
                    </div>
                    <select
                        value={roleFilter}
                        onChange={(e) => setRoleFilter(e.target.value)}
                        className="input w-40 cursor-pointer"
                    >
                        <option value="">All Roles</option>
                        <option value="ADMIN">Admin</option>
                        <option value="HR">HR</option>
                        <option value="CANDIDATE">Candidate</option>
                    </select>
                    <button type="submit" className="btn btn-primary px-8">
                        Search
                    </button>
                </form>
            </div>

            {/* Users List */}
            <div className="card shadow-2xl p-0 border-none overflow-hidden bg-slate-500/[0.02]">
                <table className="w-full">
                    <thead>
                        <tr className="border-b" style={{ borderColor: 'var(--surface-border)' }}>
                            <th className="text-left p-5 text-[9px] font-black uppercase tracking-[0.2em] opacity-40">User</th>
                            <th className="text-left p-5 text-[9px] font-black uppercase tracking-[0.2em] opacity-40">Role</th>
                            <th className="text-left p-5 text-[9px] font-black uppercase tracking-[0.2em] opacity-40">Company</th>
                            <th className="text-left p-5 text-[9px] font-black uppercase tracking-[0.2em] opacity-40">Last Login</th>
                            <th className="text-center p-5 text-[9px] font-black uppercase tracking-[0.2em] opacity-40">Status</th>
                            <th className="text-center p-5 text-[9px] font-black uppercase tracking-[0.2em] opacity-40">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="p-12 text-center opacity-30 font-black uppercase text-[10px] tracking-widest italic">
                                    No users found
                                </td>
                            </tr>
                        ) : (
                            users.map((user) => (
                                <tr
                                    key={user._id}
                                    className="border-b hover:bg-red-600/[0.02] transition-colors"
                                    style={{ borderColor: 'var(--surface-border)' }}
                                >
                                    <td className="p-5">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-xl bg-slate-500/10 flex items-center justify-center text-white font-black">
                                                {user.name.charAt(0).toUpperCase()}
                                            </div>
                                            <div>
                                                <p className="font-black text-sm" style={{ color: 'var(--text)' }}>{user.name}</p>
                                                <p className="text-[10px] font-bold opacity-40 flex items-center gap-1">
                                                    <Mail className="w-3 h-3" />
                                                    {user.email}
                                                </p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-5">
                                        <span className={`text-[8px] font-black px-2 py-1 rounded uppercase tracking-widest ${roleColors[user.role] || 'bg-slate-500/10'}`}>
                                            {user.role}
                                        </span>
                                    </td>
                                    <td className="p-5">
                                        {user.company ? (
                                            <div className="flex items-center gap-2">
                                                <Building2 className="w-4 h-4 opacity-40" />
                                                <span className="text-sm font-bold" style={{ color: 'var(--text)' }}>{user.company.name}</span>
                                            </div>
                                        ) : (
                                            <span className="text-[10px] font-bold opacity-30">-</span>
                                        )}
                                    </td>
                                    <td className="p-5">
                                        {user.lastLoginAt ? (
                                            <span className="text-[10px] font-bold opacity-60 flex items-center gap-1">
                                                <Calendar className="w-3 h-3" />
                                                {new Date(user.lastLoginAt).toLocaleDateString()}
                                            </span>
                                        ) : (
                                            <span className="text-[10px] font-bold opacity-30">Never</span>
                                        )}
                                    </td>
                                    <td className="p-5 text-center">
                                        <span className={`px-2 py-1 rounded text-[8px] font-black uppercase tracking-[0.1em] ${user.isActive ? 'bg-green-600/10 text-green-600' : 'bg-red-600/10 text-red-600'
                                            }`}>
                                            {user.isActive ? 'Active' : 'Inactive'}
                                        </span>
                                    </td>
                                    <td className="p-5">
                                        <div className="flex items-center justify-center gap-2">
                                            <Link
                                                href={`/super-admin/users/${user._id}`}
                                                title="Edit User"
                                                className="p-2 rounded-lg bg-blue-600/10 text-blue-600 hover:bg-blue-600/20 transition-all"
                                            >
                                                <Edit className="w-4 h-4" />
                                            </Link>
                                            <button
                                                onClick={() => toggleUserStatus(user._id)}
                                                disabled={actionLoading === user._id}
                                                title={user.isActive ? 'Deactivate' : 'Activate'}
                                                className={`p-2 rounded-lg transition-all ${user.isActive ? 'bg-orange-600/10 text-orange-600 hover:bg-orange-600/20' : 'bg-green-600/10 text-green-600 hover:bg-green-600/20'} disabled:opacity-50`}
                                            >
                                                <Power className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => deleteUser(user._id, user.name)}
                                                disabled={actionLoading === user._id}
                                                title="Delete User"
                                                className="p-2 rounded-lg bg-red-600/10 text-red-600 hover:bg-red-600/20 transition-all disabled:opacity-50"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>

                {/* Pagination */}
                {pagination.pages > 1 && (
                    <div className="p-5 border-t flex items-center justify-between" style={{ borderColor: 'var(--surface-border)' }}>
                        <p className="text-[10px] font-bold opacity-40">
                            Showing {((pagination.page - 1) * pagination.limit) + 1} - {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
                        </p>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setPagination({ ...pagination, page: pagination.page - 1 })}
                                disabled={pagination.page === 1}
                                className="p-2 rounded-lg bg-slate-500/5 hover:bg-slate-500/10 disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                                <ChevronLeft className="w-5 h-5" />
                            </button>
                            <button
                                onClick={() => setPagination({ ...pagination, page: pagination.page + 1 })}
                                disabled={pagination.page === pagination.pages}
                                className="p-2 rounded-lg bg-slate-500/5 hover:bg-slate-500/10 disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                                <ChevronRight className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
