'use client';

import { useEffect, useState } from 'react';
import { usersApi } from '@/lib/api';
import { User, UserRole } from '@/types';
import { useAuth } from '@/context/AuthContext';
import {
    Users,
    Plus,
    Shield,
    ShieldCheck,
    UserCog,
    User as UserIcon,
    MoreVertical,
    Check,
    X,
    Trash2
} from 'lucide-react';

const roleIcons: Record<UserRole, any> = {
    SUPER_ADMIN: ShieldCheck,
    ADMIN: Shield,
    HR: UserCog,
    USER: UserIcon,
};

const roleColors: Record<UserRole, string> = {
    SUPER_ADMIN: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    ADMIN: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    HR: 'bg-green-500/20 text-green-400 border-green-500/30',
    USER: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
};

export default function UsersPage() {
    const { user: currentUser } = useAuth();
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        role: 'USER' as UserRole,
    });
    const [formError, setFormError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const fetchUsers = async () => {
        try {
            const res = await usersApi.list();
            setUsers(res.data.users);
        } catch (error) {
            console.error('Failed to fetch users:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const handleAddUser = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormError('');
        setSubmitting(true);

        try {
            await usersApi.create(formData);
            setShowAddModal(false);
            setFormData({ name: '', email: '', password: '', role: 'USER' });
            fetchUsers();
        } catch (error: any) {
            setFormError(error.response?.data?.error || 'Failed to create user');
        } finally {
            setSubmitting(false);
        }
    };

    const handleToggleStatus = async (userId: string) => {
        try {
            await usersApi.toggleStatus(userId);
            fetchUsers();
        } catch (error) {
            console.error('Failed to toggle status:', error);
        }
    };

    const handleChangeRole = async (userId: string, newRole: UserRole) => {
        try {
            await usersApi.updateRole(userId, newRole);
            fetchUsers();
        } catch (error) {
            console.error('Failed to update role:', error);
        }
    };

    const handleDelete = async (userId: string) => {
        if (!confirm('Are you sure you want to delete this user?')) return;
        try {
            await usersApi.delete(userId);
            fetchUsers();
        } catch (error) {
            console.error('Failed to delete user:', error);
        }
    };

    const canManageUser = (targetUser: User) => {
        if (currentUser?.role === 'SUPER_ADMIN') return true;
        if (currentUser?.role === 'ADMIN' && targetUser.role !== 'SUPER_ADMIN' && targetUser.role !== 'ADMIN') return true;
        return false;
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
        );
    }

    return (
        <div className="animate-fadeIn">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                        <Users className="w-8 h-8 text-blue-500" />
                        User Management
                    </h1>
                    <p className="text-slate-400 mt-1">Manage users and their roles</p>
                </div>
                <button
                    onClick={() => setShowAddModal(true)}
                    className="btn btn-primary flex items-center gap-2"
                >
                    <Plus className="w-5 h-5" />
                    Add User
                </button>
            </div>

            {/* Users Table */}
            <div className="card overflow-hidden">
                <table className="w-full">
                    <thead className="bg-slate-700/50">
                        <tr>
                            <th className="text-left p-4 text-slate-300 font-medium">User</th>
                            <th className="text-left p-4 text-slate-300 font-medium">Role</th>
                            <th className="text-left p-4 text-slate-300 font-medium">Status</th>
                            <th className="text-left p-4 text-slate-300 font-medium">Joined</th>
                            <th className="text-right p-4 text-slate-300 font-medium">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700/50">
                        {users.map((user) => {
                            const RoleIcon = roleIcons[user.role];
                            const isCurrentUser = user._id === currentUser?.id || user.id === currentUser?.id;
                            return (
                                <tr key={user._id || user.id} className="hover:bg-slate-700/30 transition-colors">
                                    <td className="p-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold">
                                                {user.name.charAt(0)}
                                            </div>
                                            <div>
                                                <p className="font-medium text-white">
                                                    {user.name}
                                                    {isCurrentUser && <span className="text-xs text-blue-400 ml-2">(You)</span>}
                                                </p>
                                                <p className="text-sm text-slate-400">{user.email}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-4">
                                        {canManageUser(user) && !isCurrentUser ? (
                                            <select
                                                value={user.role}
                                                onChange={(e) => handleChangeRole(user._id || user.id, e.target.value as UserRole)}
                                                className={`px-3 py-1 rounded-full text-sm border ${roleColors[user.role]} bg-transparent cursor-pointer`}
                                            >
                                                {currentUser?.role === 'SUPER_ADMIN' && <option value="ADMIN">Admin</option>}
                                                <option value="HR">HR</option>
                                                <option value="USER">User</option>
                                            </select>
                                        ) : (
                                            <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm border ${roleColors[user.role]}`}>
                                                <RoleIcon className="w-4 h-4" />
                                                {user.role.replace('_', ' ')}
                                            </span>
                                        )}
                                    </td>
                                    <td className="p-4">
                                        {user.isActive !== false ? (
                                            <span className="inline-flex items-center gap-1 text-green-400">
                                                <Check className="w-4 h-4" />
                                                Active
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 text-red-400">
                                                <X className="w-4 h-4" />
                                                Inactive
                                            </span>
                                        )}
                                    </td>
                                    <td className="p-4 text-slate-400">
                                        {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '-'}
                                    </td>
                                    <td className="p-4 text-right">
                                        {canManageUser(user) && !isCurrentUser && (
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    onClick={() => handleToggleStatus(user._id || user.id)}
                                                    className={`p-2 rounded-lg ${user.isActive !== false ? 'hover:bg-red-500/20 text-red-400' : 'hover:bg-green-500/20 text-green-400'}`}
                                                    title={user.isActive !== false ? 'Deactivate' : 'Activate'}
                                                >
                                                    {user.isActive !== false ? <X className="w-4 h-4" /> : <Check className="w-4 h-4" />}
                                                </button>
                                                {currentUser?.role === 'SUPER_ADMIN' && (
                                                    <button
                                                        onClick={() => handleDelete(user._id || user.id)}
                                                        className="p-2 rounded-lg hover:bg-red-500/20 text-red-400"
                                                        title="Delete"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* Add User Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
                    <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 w-full max-w-md">
                        <h2 className="text-xl font-semibold text-white mb-4">Add New User</h2>
                        <form onSubmit={handleAddUser} className="space-y-4">
                            <div>
                                <label className="block text-sm text-slate-400 mb-1">Name</label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="input w-full"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm text-slate-400 mb-1">Email</label>
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    className="input w-full"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm text-slate-400 mb-1">Password</label>
                                <input
                                    type="password"
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    className="input w-full"
                                    minLength={6}
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm text-slate-400 mb-1">Role</label>
                                <select
                                    value={formData.role}
                                    onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })}
                                    className="input w-full"
                                >
                                    {currentUser?.role === 'SUPER_ADMIN' && <option value="ADMIN">Admin</option>}
                                    <option value="HR">HR</option>
                                    <option value="USER">User</option>
                                </select>
                            </div>
                            {formError && (
                                <p className="text-red-400 text-sm">{formError}</p>
                            )}
                            <div className="flex gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowAddModal(false)}
                                    className="btn btn-ghost flex-1"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="btn btn-primary flex-1"
                                >
                                    {submitting ? 'Creating...' : 'Create User'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
