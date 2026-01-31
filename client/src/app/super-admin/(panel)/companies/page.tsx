'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Building2, Plus, Search, Filter, ChevronLeft, ChevronRight, Users, Briefcase, FileText, Power, Trash2 } from 'lucide-react';

interface Company {
    _id: string;
    name: string;
    email: string;
    phone?: string;
    subscriptionPlan: string;
    subscriptionType: string;
    subscriptionEndDate: string;
    isActive: boolean;
    createdAt: string;
    stats: {
        jobs: number;
        recruiters: number;
        candidates: number;
    };
}

export default function CompaniesPage() {
    const [companies, setCompanies] = useState<Company[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [planFilter, setPlanFilter] = useState('');
    const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    const fetchCompanies = async () => {
        try {
            const token = localStorage.getItem('superAdminToken');
            const params = new URLSearchParams({
                page: pagination.page.toString(),
                limit: pagination.limit.toString(),
            });
            if (search) params.set('search', search);
            if (statusFilter) params.set('status', statusFilter);
            if (planFilter) params.set('plan', planFilter);

            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/super-admin/companies?${params}`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            if (!res.ok) {
                setCompanies([]);
                return;
            }

            const data = await res.json();
            setCompanies(data.companies || []);
            setPagination(prev => ({
                ...prev,
                total: data.total || 0,
                pages: data.pages || 0,
                page: data.page || prev.page
            }));
        } catch (error) {
            console.error('Failed to fetch companies:', error);
            setCompanies([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCompanies();
    }, [pagination.page, statusFilter, planFilter]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setPagination({ ...pagination, page: 1 });
        fetchCompanies();
    };

    const toggleCompanyStatus = async (companyId: string, e: React.MouseEvent) => {
        e.stopPropagation();
        setActionLoading(companyId);
        try {
            const token = localStorage.getItem('superAdminToken');
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/super-admin/companies/${companyId}/toggle-status`, {
                method: 'PATCH',
                headers: { Authorization: `Bearer ${token}` },
            });
            if (res.ok) {
                setCompanies(companies.map(c => c._id === companyId ? { ...c, isActive: !c.isActive } : c));
            }
        } catch (error) {
            console.error('Toggle status error:', error);
        } finally {
            setActionLoading(null);
        }
    };

    const deleteCompany = async (companyId: string, companyName: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!confirm(`Are you sure you want to delete "${companyName}"? This will also delete all users, jobs, and candidates associated with this company.`)) return;

        setActionLoading(companyId);
        try {
            const token = localStorage.getItem('superAdminToken');
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/super-admin/companies/${companyId}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` },
            });
            if (res.ok) {
                setCompanies(companies.filter(c => c._id !== companyId));
            }
        } catch (error) {
            console.error('Delete company error:', error);
        } finally {
            setActionLoading(null);
        }
    };

    const planColors: Record<string, string> = {
        FREE_TRIAL: 'text-slate-500 bg-slate-500/10',
        STARTER: 'text-blue-600 bg-blue-600/10',
        PRO: 'text-purple-600 bg-purple-600/10',
        ENTERPRISE: 'text-orange-600 bg-orange-600/10',
    };

    const isExpired = (endDate: string) => new Date(endDate) < new Date();

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600"></div>
            </div>
        );
    }

    return (
        <div className="animate-fadeIn max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 mb-12">
                <div>
                    <h1 className="text-5xl font-black uppercase tracking-tighter" style={{ color: 'var(--text)' }}>
                        Organizations
                    </h1>
                    <p className="opacity-40 mt-2 font-black uppercase text-[10px] tracking-[0.3em]">Manage all registered companies</p>
                </div>
                <Link
                    href="/super-admin/companies/new"
                    className="p-3 px-6 rounded-xl bg-red-600 text-white shadow-xl shadow-red-600/20 font-black uppercase text-[10px] tracking-widest flex items-center gap-3 hover:scale-105 transition-transform"
                >
                    <Plus className="w-4 h-4" />
                    Add Organization
                </Link>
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
                                placeholder="Search companies..."
                                className="input pl-12"
                            />
                        </div>
                    </div>
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="input w-40 cursor-pointer"
                    >
                        <option value="">All Status</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                    </select>
                    <select
                        value={planFilter}
                        onChange={(e) => setPlanFilter(e.target.value)}
                        className="input w-40 cursor-pointer"
                    >
                        <option value="">All Plans</option>
                        <option value="FREE_TRIAL">Free Trial</option>
                        <option value="STARTER">Starter</option>
                        <option value="PRO">Pro</option>
                        <option value="ENTERPRISE">Enterprise</option>
                    </select>
                    <button
                        type="submit"
                        className="btn btn-primary px-8"
                    >
                        <Filter className="w-4 h-4" />
                        Filter
                    </button>
                </form>
            </div>

            {/* Companies List */}
            <div className="card shadow-2xl p-0 border-none overflow-hidden bg-slate-500/[0.02]">
                <table className="w-full">
                    <thead>
                        <tr className="border-b" style={{ borderColor: 'var(--surface-border)' }}>
                            <th className="text-left p-5 text-[9px] font-black uppercase tracking-[0.2em] opacity-40">Organization</th>
                            <th className="text-left p-5 text-[9px] font-black uppercase tracking-[0.2em] opacity-40">Plan</th>
                            <th className="text-center p-5 text-[9px] font-black uppercase tracking-[0.2em] opacity-40">Recruiters</th>
                            <th className="text-center p-5 text-[9px] font-black uppercase tracking-[0.2em] opacity-40">Jobs</th>
                            <th className="text-center p-5 text-[9px] font-black uppercase tracking-[0.2em] opacity-40">Candidates</th>
                            <th className="text-left p-5 text-[9px] font-black uppercase tracking-[0.2em] opacity-40">Expires</th>
                            <th className="text-center p-5 text-[9px] font-black uppercase tracking-[0.2em] opacity-40">Status</th>
                            <th className="text-center p-5 text-[9px] font-black uppercase tracking-[0.2em] opacity-40">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {companies.length === 0 ? (
                            <tr>
                                <td colSpan={8} className="p-12 text-center opacity-30 font-black uppercase text-[10px] tracking-widest italic">
                                    No organizations found
                                </td>
                            </tr>
                        ) : (
                            companies.map((company) => (
                                <tr
                                    key={company._id}
                                    className="border-b hover:bg-red-600/[0.02] transition-colors cursor-pointer group"
                                    style={{ borderColor: 'var(--surface-border)' }}
                                    onClick={() => window.location.href = `/super-admin/companies/${company._id}`}
                                >
                                    <td className="p-5">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-xl bg-red-600/10 flex items-center justify-center text-red-600">
                                                <Building2 className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <p className="font-black text-sm group-hover:text-red-600 transition-colors" style={{ color: 'var(--text)' }}>{company.name}</p>
                                                <p className="text-[10px] font-bold opacity-40">{company.email}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-5">
                                        <span className={`text-[8px] font-black px-2 py-1 rounded uppercase tracking-widest ${planColors[company.subscriptionPlan]}`}>
                                            {company.subscriptionPlan.replace('_', ' ')}
                                        </span>
                                    </td>
                                    <td className="p-5 text-center">
                                        <div className="flex items-center justify-center gap-1.5">
                                            <Users className="w-4 h-4 text-blue-600" />
                                            <span className="font-black text-sm">{company.stats?.recruiters ?? 0}</span>
                                        </div>
                                    </td>
                                    <td className="p-5 text-center">
                                        <div className="flex items-center justify-center gap-1.5">
                                            <Briefcase className="w-4 h-4 text-purple-600" />
                                            <span className="font-black text-sm">{company.stats?.jobs ?? 0}</span>
                                        </div>
                                    </td>
                                    <td className="p-5 text-center">
                                        <div className="flex items-center justify-center gap-1.5">
                                            <FileText className="w-4 h-4 text-indigo-600" />
                                            <span className="font-black text-sm">{company.stats?.candidates ?? 0}</span>
                                        </div>
                                    </td>
                                    <td className="p-5">
                                        <span className={`text-[10px] font-bold ${isExpired(company.subscriptionEndDate) ? 'text-red-600' : 'opacity-60'}`}>
                                            {new Date(company.subscriptionEndDate).toLocaleDateString()}
                                        </span>
                                    </td>
                                    <td className="p-5 text-center">
                                        <span className={`px-2 py-1 rounded text-[8px] font-black uppercase tracking-[0.1em] ${company.isActive && !isExpired(company.subscriptionEndDate)
                                            ? 'bg-green-600/10 text-green-600'
                                            : 'bg-red-600/10 text-red-600'
                                            }`}>
                                            {company.isActive && !isExpired(company.subscriptionEndDate) ? 'Active' : 'Inactive'}
                                        </span>
                                    </td>
                                    <td className="p-5">
                                        <div className="flex items-center justify-center gap-2">
                                            <button
                                                onClick={(e) => toggleCompanyStatus(company._id, e)}
                                                disabled={actionLoading === company._id}
                                                title={company.isActive ? 'Deactivate' : 'Activate'}
                                                className={`p-2 rounded-lg transition-all ${company.isActive ? 'bg-orange-600/10 text-orange-600 hover:bg-orange-600/20' : 'bg-green-600/10 text-green-600 hover:bg-green-600/20'} disabled:opacity-50`}
                                            >
                                                <Power className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={(e) => deleteCompany(company._id, company.name, e)}
                                                disabled={actionLoading === company._id}
                                                title="Delete Company"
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
