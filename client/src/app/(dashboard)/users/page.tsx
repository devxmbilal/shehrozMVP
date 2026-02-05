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
    Trash2,
    Edit,
    Search
} from 'lucide-react';

const roleIcons: Record<UserRole, any> = {
    SUPER_ADMIN: ShieldCheck,
    ADMIN: Shield,
    HR: UserCog,
    CANDIDATE: UserIcon,
};

const roleColors: Record<UserRole, string> = {
    SUPER_ADMIN: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    ADMIN: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    HR: 'bg-green-500/20 text-green-400 border-green-500/30',
    CANDIDATE: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
};

export default function UsersPage() {
    const { user: currentUser } = useAuth();
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        role: 'CANDIDATE' as UserRole,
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
            setFormData({ name: '', email: '', password: '', role: 'CANDIDATE' });
            fetchUsers();
        } catch (error: any) {
            setFormError(error.response?.data?.error || 'Failed to create user');
        } finally {
            setSubmitting(false);
        }
    };

    const handleEditUser = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingUser) return;

        setFormError('');
        setSubmitting(true);

        try {
            const updateData: any = {
                name: formData.name,
                email: formData.email,
                role: formData.role
            };
            if (formData.password) {
                updateData.password = formData.password;
            }

            await usersApi.update(editingUser._id || editingUser.id, updateData);
            setShowEditModal(false);
            setEditingUser(null);
            setFormData({ name: '', email: '', password: '', role: 'CANDIDATE' });
            fetchUsers();
        } catch (error: any) {
            setFormError(error.response?.data?.error || 'Failed to update user');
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
        if (currentUser?.role === 'ADMIN') return true; // ADMIN can manage all users in their company
        return false;
    };

    // Filter users based on search
    const filteredUsers = users.filter(user =>
        user.name.toLowerCase().includes(search.toLowerCase()) ||
        user.email.toLowerCase().includes(search.toLowerCase())
    );

    if (loading || !currentUser) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
        );
    }

    return (
        <div className="animate-fadeIn">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-6 mb-10">
                <div>
                    <h1 className="text-4xl font-black uppercase tracking-tight flex items-center gap-4" style={{ color: 'var(--text)' }}>
                        <Users className="w-10 h-10 text-blue-600" />
                        Access Control
                    </h1>
                    <p className="opacity-60 mt-1 font-medium italic">Manage organization members and permission hierarchies</p>
                </div>
                <button
                    onClick={() => setShowAddModal(true)}
                    className="p-3 px-6 rounded-xl bg-blue-600 text-white shadow-xl shadow-blue-600/20 flex items-center gap-2 font-black uppercase text-[10px] tracking-widest hover:scale-[1.02] transition-transform"
                >
                    <Plus className="w-4 h-4" />
                    Provision User
                </button>
            </div>

            {/* Search Bar */}
            <div className="mb-6">
                <div className="relative max-w-md">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 opacity-40" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by name or email..."
                        className="input pl-12 py-4 w-full"
                        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--surface-border)', color: 'var(--text)' }}
                    />
                </div>
            </div>

            {/* Users Table */}
            <div className="card shadow-2xl overflow-hidden border-none p-0 bg-slate-500/[0.02]">
                <table className="w-full border-collapse">
                    <thead>
                        <tr className="bg-slate-500/5">
                            <th className="text-left p-6 text-[10px] font-black uppercase tracking-widest opacity-60">Identity Domain</th>
                            <th className="text-left p-6 text-[10px] font-black uppercase tracking-widest opacity-60">Security Level</th>
                            <th className="text-left p-6 text-[10px] font-black uppercase tracking-widest opacity-60">Status</th>
                            <th className="text-left p-6 text-[10px] font-black uppercase tracking-widest opacity-60">Provisioned At</th>
                            <th className="text-right p-6 text-[10px] font-black uppercase tracking-widest opacity-60">Operations</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-500/5">
                        {filteredUsers.map((user) => {
                            const RoleIcon = roleIcons[user.role] || UserIcon;
                            const currentUserId = currentUser?._id || currentUser?.id;
                            const userId = user._id || user.id;
                            const isCurrentUser = userId === currentUserId;
                            return (
                                <tr key={user._id || user.id} className="hover:bg-blue-600/[0.02] transition-colors group">
                                    <td className="p-6">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-black shadow-lg shadow-blue-500/20 text-lg uppercase">
                                                {user.name.charAt(0)}
                                            </div>
                                            <div>
                                                <p className="font-bold text-sm uppercase tracking-tight" style={{ color: 'var(--text)' }}>
                                                    {user.name}
                                                    {isCurrentUser && <span className="text-[10px] text-blue-500 font-black ml-2 px-1.5 py-0.5 bg-blue-500/10 rounded uppercase tracking-widest">Self</span>}
                                                </p>
                                                <p className="text-[10px] font-black opacity-30 uppercase tracking-tighter">{user.email}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-6">
                                        {canManageUser(user) && !isCurrentUser ? (
                                            <select
                                                value={user.role}
                                                onChange={(e) => handleChangeRole(user._id || user.id, e.target.value as UserRole)}
                                                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all cursor-pointer bg-white/5 ${roleColors[user.role] || 'bg-slate-500/20 text-slate-400 border-slate-500/30'}`}
                                                style={{ background: 'var(--surface-hover)', borderColor: 'var(--surface-border)' }}
                                            >
                                                {currentUser?.role === 'SUPER_ADMIN' && <option value="ADMIN">ADMINISTRATOR</option>}
                                                <option value="HR">RECRUITER / HR</option>
                                                <option value="CANDIDATE">CANDIDATE</option>
                                            </select>
                                        ) : (
                                            <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black border uppercase tracking-widest ${roleColors[user.role] || 'bg-slate-500/20 text-slate-400 border-slate-500/30'}`}>
                                                <RoleIcon className="w-3.5 h-3.5" />
                                                {user.role.replace('_', ' ')}
                                            </span>
                                        )}
                                    </td>
                                    <td className="p-6">
                                        {user.isActive !== false ? (
                                            <span className="inline-flex items-center gap-2 text-[10px] font-black uppercase text-green-500 bg-green-500/10 px-3 py-1.5 rounded-lg tracking-widest">
                                                <Check className="w-3.5 h-3.5" />
                                                Active
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-2 text-[10px] font-black uppercase text-red-500 bg-red-500/10 px-3 py-1.5 rounded-lg tracking-widest">
                                                <X className="w-3.5 h-3.5" />
                                                Deactivated
                                            </span>
                                        )}
                                    </td>
                                    <td className="p-6">
                                        <div className="text-[10px] font-black uppercase tracking-widest opacity-40">
                                            {user.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '-'}
                                        </div>
                                    </td>
                                    <td className="p-6 text-right">
                                        {canManageUser(user) && !isCurrentUser && (
                                            <div className="flex items-center justify-end gap-3">
                                                <button
                                                    onClick={() => handleToggleStatus(user._id || user.id)}
                                                    className={`p-2.5 rounded-xl transition-all border border-transparent ${user.isActive !== false ? 'hover:bg-red-500/10 text-red-500 hover:border-red-500/20' : 'hover:bg-green-500/10 text-green-500 hover:border-green-500/20'}`}
                                                    title={user.isActive !== false ? 'Restrict Access' : 'Restore Access'}
                                                >
                                                    {user.isActive !== false ? <X className="w-4 h-4" /> : <Check className="w-4 h-4" />}
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        setEditingUser(user);
                                                        setFormData({
                                                            name: user.name,
                                                            email: user.email,
                                                            password: '',
                                                            role: user.role
                                                        });
                                                        setShowEditModal(true);
                                                    }}
                                                    className="p-2.5 rounded-xl hover:bg-blue-500/10 text-blue-500 hover:border-blue-500/20 transition-all border border-transparent"
                                                    title="Edit User"
                                                >
                                                    <Edit className="w-4 h-4" />
                                                </button>
                                                {(currentUser?.role === 'SUPER_ADMIN' || currentUser?.role === 'ADMIN') && (
                                                    <button
                                                        onClick={() => handleDelete(user._id || user.id)}
                                                        className="p-2.5 rounded-xl hover:bg-red-600 text-red-500 hover:text-white transition-all shadow-lg hover:shadow-red-600/20 border border-transparent hover:border-red-600/20"
                                                        title="Purge Record"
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
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
                    <div className="bg-slate-800 border-none rounded-3xl p-10 w-full max-w-md shadow-2xl relative overflow-hidden"
                        style={{ background: 'var(--surface)', border: '1px solid var(--surface-border)' }}>
                        <div className="absolute top-0 left-0 w-full h-1.5 bg-blue-600 drop-shadow-[0_0_10px_rgba(59,130,246,0.5)]"></div>

                        <h2 className="text-3xl font-black mb-2 uppercase tracking-tight" style={{ color: 'var(--text)' }}>New Provision</h2>
                        <p className="opacity-40 text-[10px] font-black uppercase tracking-widest mb-10 italic">Grant workspace access to a new team member</p>

                        <form onSubmit={handleAddUser} className="space-y-6">
                            <div className="space-y-2">
                                <label className="input-label ml-1">Full Legal Name</label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="input font-bold py-4 border-none shadow-inner"
                                    placeholder="e.g. Johnathan Doe"
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="input-label ml-1">Workspace Email</label>
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    className="input font-bold py-4 border-none shadow-inner"
                                    placeholder="john@organization.com"
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="input-label ml-1">Access Credentials (Password)</label>
                                <input
                                    type="password"
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    className="input font-bold py-4 border-none shadow-inner"
                                    placeholder="••••••••"
                                    minLength={6}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="input-label ml-1">Permission Tier</label>
                                <select
                                    value={formData.role}
                                    onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })}
                                    className="input font-bold py-4 border-none shadow-inner cursor-pointer"
                                >
                                    {currentUser?.role === 'SUPER_ADMIN' && <option value="ADMIN">ADMINISTRATOR</option>}
                                    <option value="HR">RECRUITER / HR</option>
                                    <option value="CANDIDATE">CANDIDATE</option>
                                </select>
                            </div>
                            {formError && (
                                <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-[10px] font-black uppercase tracking-widest animate-shake">
                                    {formError}
                                </div>
                            )}
                            <div className="flex gap-4 pt-6">
                                <button
                                    type="button"
                                    onClick={() => setShowAddModal(false)}
                                    className="btn btn-secondary flex-1 py-4 font-black uppercase text-[10px] tracking-widest"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="btn btn-primary flex-1 py-4 font-black uppercase text-[10px] tracking-widest shadow-xl shadow-blue-600/20"
                                >
                                    {submitting ? 'Encrypting...' : 'Provision Access'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit User Modal */}
            {showEditModal && editingUser && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
                    <div className="bg-slate-800 border-none rounded-3xl p-10 w-full max-w-md shadow-2xl relative overflow-hidden"
                        style={{ background: 'var(--surface)', border: '1px solid var(--surface-border)' }}>
                        <div className="absolute top-0 left-0 w-full h-1.5 bg-blue-600 drop-shadow-[0_0_10px_rgba(59,130,246,0.5)]"></div>

                        <h2 className="text-3xl font-black mb-2 uppercase tracking-tight" style={{ color: 'var(--text)' }}>Edit User</h2>
                        <p className="opacity-40 text-[10px] font-black uppercase tracking-widest mb-10 italic">Update user details and permissions</p>

                        <form onSubmit={handleEditUser} className="space-y-6">
                            <div className="space-y-2">
                                <label className="input-label ml-1">Full Legal Name</label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="input font-bold py-4 border-none shadow-inner"
                                    placeholder="e.g. Johnathan Doe"
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="input-label ml-1">Workspace Email</label>
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    className="input font-bold py-4 border-none shadow-inner"
                                    placeholder="john@organization.com"
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="input-label ml-1">New Password (Leave blank to keep current)</label>
                                <input
                                    type="password"
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    className="input font-bold py-4 border-none shadow-inner"
                                    placeholder="••••••••"
                                    minLength={6}
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="input-label ml-1">Permission Tier</label>
                                <select
                                    value={formData.role}
                                    onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })}
                                    className="input font-bold py-4 border-none shadow-inner cursor-pointer"
                                >
                                    {currentUser?.role === 'SUPER_ADMIN' && <option value="ADMIN">ADMINISTRATOR</option>}
                                    <option value="HR">RECRUITER / HR</option>
                                    <option value="CANDIDATE">CANDIDATE</option>
                                </select>
                            </div>
                            {formError && (
                                <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-[10px] font-black uppercase tracking-widest animate-shake">
                                    {formError}
                                </div>
                            )}
                            <div className="flex gap-4 pt-6">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowEditModal(false);
                                        setEditingUser(null);
                                        setFormData({ name: '', email: '', password: '', role: 'CANDIDATE' });
                                        setFormError('');
                                    }}
                                    className="btn btn-secondary flex-1 py-4 font-black uppercase text-[10px] tracking-widest"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="btn btn-primary flex-1 py-4 font-black uppercase text-[10px] tracking-widest shadow-xl shadow-blue-600/20"
                                >
                                    {submitting ? 'Updating...' : 'Update User'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
