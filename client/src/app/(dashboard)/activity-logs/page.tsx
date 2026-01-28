'use client';

import { useEffect, useState } from 'react';
import { activityLogsApi } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import {
    Activity,
    Briefcase,
    FileText,
    Users,
    UserPlus,
    LogIn,
    Settings,
    ChevronLeft,
    ChevronRight
} from 'lucide-react';

interface ActivityLog {
    _id: string;
    user: { name: string; email: string; role: string };
    action: string;
    entity: string;
    entityId?: string;
    details?: string;
    createdAt: string;
}

interface Pagination {
    page: number;
    limit: number;
    total: number;
    pages: number;
}

const actionIcons: Record<string, any> = {
    CREATE_JOB: Briefcase,
    UPDATE_JOB: Briefcase,
    DELETE_JOB: Briefcase,
    UPLOAD_CV: FileText,
    ANALYZE_CV: FileText,
    CREATE_INTERVIEW: Users,
    COMPLETE_INTERVIEW: Users,
    CREATE_USER: UserPlus,
    UPDATE_USER: UserPlus,
    DELETE_USER: UserPlus,
    LOGIN: LogIn,
    UPDATE_SETTINGS: Settings,
};

const actionColors: Record<string, string> = {
    CREATE_JOB: 'text-green-400',
    UPDATE_JOB: 'text-blue-400',
    DELETE_JOB: 'text-red-400',
    UPLOAD_CV: 'text-purple-400',
    ANALYZE_CV: 'text-purple-400',
    CREATE_INTERVIEW: 'text-yellow-400',
    COMPLETE_INTERVIEW: 'text-green-400',
    CREATE_USER: 'text-blue-400',
    UPDATE_USER: 'text-blue-400',
    DELETE_USER: 'text-red-400',
    LOGIN: 'text-slate-400',
    UPDATE_SETTINGS: 'text-slate-400',
};

export default function ActivityLogsPage() {
    const { user } = useAuth();
    const [logs, setLogs] = useState<ActivityLog[]>([]);
    const [pagination, setPagination] = useState<Pagination>({
        page: 1,
        limit: 20,
        total: 0,
        pages: 0,
    });
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('');
    const [stats, setStats] = useState<{
        totalToday: number;
        totalWeek: number;
        byAction: Record<string, number>;
    } | null>(null);

    const fetchLogs = async (page = 1) => {
        setLoading(true);
        try {
            const params: Record<string, unknown> = { page, limit: 20 };
            if (filter) params.action = filter;

            const [logsRes, statsRes] = await Promise.all([
                activityLogsApi.list(params as any),
                activityLogsApi.stats(),
            ]);

            setLogs(logsRes.data.logs);
            setPagination(logsRes.data.pagination);
            setStats(statsRes.data.stats);
        } catch (error) {
            console.error('Failed to fetch logs:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLogs();
    }, [filter]);

    const formatTime = (date: string) => {
        const d = new Date(date);
        return d.toLocaleString();
    };

    const formatAction = (action: string) => {
        return action.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (l) => l.toUpperCase());
    };

    if (loading && logs.length === 0) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
        );
    }

    return (
        <div className="animate-fadeIn">
            {/* Header */}
            <div className="mb-10 flex flex-col sm:flex-row items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black uppercase tracking-tight flex items-center gap-4" style={{ color: 'var(--text)' }}>
                        <Activity className="w-10 h-10 text-blue-600" />
                        Audit Trail
                    </h1>
                    <p className="opacity-60 mt-1 font-medium italic">Comprehensive log of all administrative and automated actions</p>
                </div>

                {/* Filter */}
                <div className="relative group w-full sm:w-auto">
                    <select
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        className="input py-3 pl-4 pr-10 font-black text-[10px] uppercase tracking-widest border-none bg-slate-500/5 hover:bg-slate-500/10 transition-all cursor-pointer appearance-none shadow-sm min-w-[200px]"
                    >
                        <option value="">Filter Actions: All</option>
                        <option value="CREATE_JOB">Create Job</option>
                        <option value="UPDATE_JOB">Update Job</option>
                        <option value="UPLOAD_CV">Upload CV</option>
                        <option value="ANALYZE_CV">Analyze CV</option>
                        <option value="CREATE_INTERVIEW">Create Interview</option>
                        <option value="CREATE_USER">Create User</option>
                        <option value="LOGIN">Security: Login</option>
                    </select>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none opacity-40">
                        <ChevronRight className="w-4 h-4 rotate-90" />
                    </div>
                </div>
            </div>

            {/* Stats Cards */}
            {stats && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
                    <div className="card shadow-xl group hover:scale-[1.02] transition-transform">
                        <p className="opacity-40 text-[10px] font-black uppercase tracking-widest mb-2">Today's Volume</p>
                        <p className="text-4xl font-black text-blue-600 group-hover:drop-shadow-[0_0_10px_rgba(59,130,246,0.2)]">{stats.totalToday}</p>
                    </div>
                    <div className="card shadow-xl group hover:scale-[1.02] transition-transform">
                        <p className="opacity-40 text-[10px] font-black uppercase tracking-widest mb-2">Weekly Velocity</p>
                        <p className="text-4xl font-black text-purple-600 group-hover:drop-shadow-[0_0_10px_rgba(168,85,247,0.2)]">{stats.totalWeek}</p>
                    </div>
                    <div className="card shadow-xl group hover:scale-[1.02] transition-transform">
                        <p className="opacity-40 text-[10px] font-black uppercase tracking-widest mb-2">Archive Total</p>
                        <p className="text-4xl font-black uppercase py-0.5" style={{ color: 'var(--text)' }}>{pagination.total}</p>
                    </div>
                </div>
            )}

            {/* Logs Table */}
            <div className="card shadow-2xl overflow-hidden border-none p-0 bg-slate-500/[0.02]">
                <table className="w-full border-collapse">
                    <thead>
                        <tr className="bg-slate-500/5">
                            <th className="text-left p-6 text-[10px] font-black uppercase tracking-widest opacity-60">Action Category</th>
                            <th className="text-left p-6 text-[10px] font-black uppercase tracking-widest opacity-60">Identity</th>
                            <th className="text-left p-6 text-[10px] font-black uppercase tracking-widest opacity-60">Operation Details</th>
                            <th className="text-left p-6 text-[10px] font-black uppercase tracking-widest opacity-60">Timestamp</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-500/5">
                        {logs.map((log) => {
                            const Icon = actionIcons[log.action] || Activity;
                            const color = actionColors[log.action] || 'text-slate-400';
                            return (
                                <tr key={log._id} className="hover:bg-blue-600/[0.02] transition-colors group">
                                    <td className="p-6">
                                        <div className="flex items-center gap-4">
                                            <div className="p-2.5 rounded-xl bg-slate-500/5 group-hover:bg-blue-600/5 transition-colors">
                                                <Icon className={`w-4 h-4 ${color}`} />
                                            </div>
                                            <span className={`${color} text-xs font-black uppercase tracking-widest`}>{formatAction(log.action)}</span>
                                        </div>
                                    </td>
                                    <td className="p-6">
                                        <div className="flex flex-col">
                                            <span className="text-sm font-bold uppercase tracking-tight" style={{ color: 'var(--text)' }}>{log.user?.name || 'Automated System'}</span>
                                            <span className="text-[10px] font-black opacity-30 uppercase tracking-tighter">{log.user?.email}</span>
                                        </div>
                                    </td>
                                    <td className="p-6">
                                        <div className="text-xs font-medium opacity-70 group-hover:opacity-100 transition-opacity" style={{ color: 'var(--text)' }}>
                                            {log.details || log.entity}
                                        </div>
                                    </td>
                                    <td className="p-6">
                                        <div className="text-[10px] font-black uppercase tracking-widest opacity-40">
                                            {formatTime(log.createdAt)}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
                <div className="flex items-center justify-between mt-8 p-4 rounded-2xl bg-slate-500/5">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40 italic">
                        Batch Control / View {pagination.page} <span className="mx-2">::</span> Archive {pagination.pages}
                    </p>
                    <div className="flex gap-4">
                        <button
                            onClick={() => fetchLogs(pagination.page - 1)}
                            disabled={pagination.page <= 1}
                            className="p-3 rounded-xl bg-slate-500/5 hover:bg-slate-500/10 disabled:opacity-20 transition-all border border-transparent hover:border-slate-500/10 shadow-sm"
                        >
                            <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                            onClick={() => fetchLogs(pagination.page + 1)}
                            disabled={pagination.page >= pagination.pages}
                            className="p-3 rounded-xl bg-slate-500/5 hover:bg-slate-500/10 disabled:opacity-20 transition-all border border-transparent hover:border-slate-500/10 shadow-sm"
                        >
                            <ChevronRight className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
