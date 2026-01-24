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
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                    <Activity className="w-8 h-8 text-blue-500" />
                    Activity Logs
                </h1>
                <p className="text-slate-400 mt-1">Track all user actions in the system</p>
            </div>

            {/* Stats Cards */}
            {stats && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div className="card">
                        <p className="text-slate-400 text-sm">Today's Activity</p>
                        <p className="text-2xl font-bold text-white">{stats.totalToday}</p>
                    </div>
                    <div className="card">
                        <p className="text-slate-400 text-sm">This Week</p>
                        <p className="text-2xl font-bold text-white">{stats.totalWeek}</p>
                    </div>
                    <div className="card">
                        <p className="text-slate-400 text-sm">Total Records</p>
                        <p className="text-2xl font-bold text-white">{pagination.total}</p>
                    </div>
                </div>
            )}

            {/* Filter */}
            <div className="mb-6">
                <select
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    className="input w-48"
                >
                    <option value="">All Actions</option>
                    <option value="CREATE_JOB">Create Job</option>
                    <option value="UPDATE_JOB">Update Job</option>
                    <option value="UPLOAD_CV">Upload CV</option>
                    <option value="ANALYZE_CV">Analyze CV</option>
                    <option value="CREATE_INTERVIEW">Create Interview</option>
                    <option value="CREATE_USER">Create User</option>
                    <option value="LOGIN">Login</option>
                </select>
            </div>

            {/* Logs Table */}
            <div className="card overflow-hidden">
                <table className="w-full">
                    <thead className="bg-slate-700/50">
                        <tr>
                            <th className="text-left p-4 text-slate-300 font-medium">Action</th>
                            <th className="text-left p-4 text-slate-300 font-medium">User</th>
                            <th className="text-left p-4 text-slate-300 font-medium">Details</th>
                            <th className="text-left p-4 text-slate-300 font-medium">Time</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700/50">
                        {logs.map((log) => {
                            const Icon = actionIcons[log.action] || Activity;
                            const color = actionColors[log.action] || 'text-slate-400';
                            return (
                                <tr key={log._id} className="hover:bg-slate-700/30">
                                    <td className="p-4">
                                        <div className="flex items-center gap-2">
                                            <Icon className={`w-4 h-4 ${color}`} />
                                            <span className={color}>{formatAction(log.action)}</span>
                                        </div>
                                    </td>
                                    <td className="p-4">
                                        <p className="text-white">{log.user?.name || 'Unknown'}</p>
                                        <p className="text-xs text-slate-400">{log.user?.email}</p>
                                    </td>
                                    <td className="p-4 text-slate-300">
                                        {log.details || log.entity}
                                    </td>
                                    <td className="p-4 text-slate-400 text-sm">
                                        {formatTime(log.createdAt)}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
                <div className="flex items-center justify-between mt-4">
                    <p className="text-slate-400 text-sm">
                        Page {pagination.page} of {pagination.pages}
                    </p>
                    <div className="flex gap-2">
                        <button
                            onClick={() => fetchLogs(pagination.page - 1)}
                            disabled={pagination.page <= 1}
                            className="btn btn-ghost disabled:opacity-50"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                            onClick={() => fetchLogs(pagination.page + 1)}
                            disabled={pagination.page >= pagination.pages}
                            className="btn btn-ghost disabled:opacity-50"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
