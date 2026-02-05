'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { assessmentApi, jobsApi, candidatesApi, interviewsApi } from '@/lib/api';
import { Job } from '@/types';
import {
    ClipboardCheck, Users, Trophy, Settings,
    ChevronRight, CheckCircle, XCircle, Clock,
    AlertCircle, Star, Target, MessageSquare, Mail
} from 'lucide-react';
import { toast } from 'react-hot-toast';

interface AssessmentStats {
    total: number;
    round1Passed: number;
    round2Passed: number;
    round3Passed: number;
    hired: number;
}

interface AssessmentData {
    _id: string;
    candidate: { _id: string; name: string; email: string };
    job: { _id: string; title: string };
    status: string;
    round1: { percentage: number; passed: boolean };
    round2: { percentage: number; passed: boolean };
    round3: { passed: boolean };
    overrideRound1: boolean;
    overrideRound2: boolean;
    finalDecision: string;
    createdAt: string;
}

export default function AssessmentsPage() {
    const [assessments, setAssessments] = useState<AssessmentData[]>([]);
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedJob, setSelectedJob] = useState('');
    const [stats, setStats] = useState<AssessmentStats | null>(null);
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    // Schedule modal state
    const [scheduleModal, setScheduleModal] = useState<{
        candidateId: string;
        candidateName: string;
        assessmentId: string;
    } | null>(null);
    const [scheduleData, setScheduleData] = useState({
        date: '',
        time: ''
    });

    // Config modal
    const [showConfig, setShowConfig] = useState<string | null>(null);
    const [config, setConfig] = useState({
        round1PassPercentage: 60,
        round2PassPercentage: 70,
        round1QuestionCount: 20,
        round2QuestionCount: 20,
    });

    useEffect(() => {
        fetchData();
    }, [selectedJob]);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [assessRes, jobsRes] = await Promise.all([
                selectedJob
                    ? assessmentApi.getJobResults(selectedJob)
                    : assessmentApi.getAll(),
                jobsApi.list(),
            ]);

            setAssessments(assessRes.data.assessments);
            setJobs(jobsRes.data.jobs);
            if (assessRes.data.stats) setStats(assessRes.data.stats);
        } catch (error) {
            console.error('Failed to fetch data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleOverride = async (assessmentId: string, round: 'round1' | 'round2') => {
        try {
            await assessmentApi.override(assessmentId, round);
            fetchData();
        } catch (error) {
            console.error('Override failed:', error);
        }
    };

    const handleFinalDecision = async (assessmentId: string, decision: 'HIRED' | 'REJECTED') => {
        try {
            await assessmentApi.finalDecision(assessmentId, decision);
            fetchData();
        } catch (error) {
            console.error('Decision failed:', error);
        }
    };

    const handleMoveToManualInterview = (candidateId: string, candidateName: string, assessmentId: string) => {
        // Open schedule modal
        setScheduleModal({ candidateId, candidateName, assessmentId });
        setScheduleData({ date: '', time: '' });
    };

    const handleScheduleInterview = async () => {
        if (!scheduleModal || !scheduleData.date || !scheduleData.time) {
            toast.error('Please select both date and time');
            return;
        }

        try {
            setActionLoading(scheduleModal.assessmentId);

            // Create interview with schedule using proper API
            await interviewsApi.create({
                candidateId: scheduleModal.candidateId,
                scheduledAt: new Date(`${scheduleData.date}T${scheduleData.time}`).toISOString(),
                interviewDate: new Date(scheduleData.date).toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                }),
                interviewTime: scheduleData.time
            });

            toast.success(`Interview scheduled! Email sent to ${scheduleModal.candidateName}`);
            setScheduleModal(null);
            fetchData();
        } catch (error) {
            console.error('Schedule interview failed:', error);
            toast.error('Failed to schedule interview');
        } finally {
            setActionLoading(null);
        }
    };

    const handleRejectCandidate = async (candidateId: string) => {
        if (!confirm('Are you sure you want to reject this candidate?')) return;
        try {
            await candidatesApi.updateStage(candidateId, 'REJECTED');
            fetchData();
        } catch (error) {
            console.error('Reject failed:', error);
        }
    };

    const openConfigModal = async (jobId: string) => {
        try {
            const res = await assessmentApi.getConfig(jobId);
            setConfig(res.data.config);
            setShowConfig(jobId);
        } catch (error) {
            console.error('Failed to get config:', error);
        }
    };

    const saveConfig = async () => {
        if (!showConfig) return;
        try {
            await assessmentApi.updateConfig(showConfig, config);
            setShowConfig(null);
        } catch (error) {
            console.error('Failed to save config:', error);
        }
    };

    const getStatusBadge = (status: string) => {
        const styles: Record<string, string> = {
            'PENDING': 'bg-slate-500/10 text-slate-400',
            'ROUND1_IN_PROGRESS': 'bg-blue-500/10 text-blue-600',
            'ROUND1_COMPLETE': 'bg-green-500/10 text-green-600',
            'ROUND1_FAILED': 'bg-red-500/10 text-red-600',
            'ROUND2_IN_PROGRESS': 'bg-blue-500/10 text-blue-600',
            'ROUND2_COMPLETE': 'bg-green-500/10 text-green-600',
            'ROUND2_FAILED': 'bg-red-500/10 text-red-600',
            'ROUND3_SCHEDULED': 'bg-purple-500/10 text-purple-600',
            'COMPLETED': 'bg-green-600/20 text-green-600',
            'REJECTED': 'bg-red-600/20 text-red-600',
        };
        return styles[status] || 'bg-slate-500/10';
    };

    return (
        <div className="animate-fadeIn">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-6 mb-8">
                <div>
                    <h1 className="text-4xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>
                        AI Assessment
                    </h1>
                    <p className="opacity-60 mt-1 font-medium italic">AI-Powered Candidate Assessment System</p>
                </div>
            </div>

            {/* Stats Cards */}
            {stats && (
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
                    <div className="card p-4 text-center">
                        <Users className="w-6 h-6 mx-auto mb-2 opacity-40" />
                        <p className="text-2xl font-black">{stats.total}</p>
                        <p className="text-[10px] font-black uppercase opacity-40">Total</p>
                    </div>
                    <div className="card p-4 text-center">
                        <Target className="w-6 h-6 mx-auto mb-2 text-blue-600" />
                        <p className="text-2xl font-black text-blue-600">{stats.round1Passed}</p>
                        <p className="text-[10px] font-black uppercase opacity-40">R1 Passed</p>
                    </div>
                    <div className="card p-4 text-center">
                        <Star className="w-6 h-6 mx-auto mb-2 text-indigo-600" />
                        <p className="text-2xl font-black text-indigo-600">{stats.round2Passed}</p>
                        <p className="text-[10px] font-black uppercase opacity-40">R2 Passed</p>
                    </div>
                    <div className="card p-4 text-center">
                        <CheckCircle className="w-6 h-6 mx-auto mb-2 text-purple-600" />
                        <p className="text-2xl font-black text-purple-600">{stats.round3Passed}</p>
                        <p className="text-[10px] font-black uppercase opacity-40">R3 Passed</p>
                    </div>
                    <div className="card p-4 text-center">
                        <Trophy className="w-6 h-6 mx-auto mb-2 text-green-600" />
                        <p className="text-2xl font-black text-green-600">{stats.hired}</p>
                        <p className="text-[10px] font-black uppercase opacity-40">Hired</p>
                    </div>
                </div>
            )}

            {/* Filters */}
            <div className="flex gap-4 mb-8 flex-wrap items-center">
                <select
                    value={selectedJob}
                    onChange={(e) => setSelectedJob(e.target.value)}
                    className="input py-3 px-4 min-w-[250px]"
                >
                    <option value="">All Jobs</option>
                    {jobs.map((job) => (
                        <option key={job._id} value={job._id}>{job.title}</option>
                    ))}
                </select>

                {selectedJob && (
                    <button
                        onClick={() => openConfigModal(selectedJob)}
                        className="btn btn-secondary flex items-center gap-2"
                    >
                        <Settings className="w-4 h-4" /> Configure Pass %
                    </button>
                )}
            </div>

            {/* Assessments Table */}
            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
                </div>
            ) : assessments.length === 0 ? (
                <div className="card text-center py-24 border-2 border-dashed border-slate-500/10">
                    <ClipboardCheck className="w-16 h-16 mx-auto mb-6 opacity-20" />
                    <h3 className="text-xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>
                        No Assessments Yet
                    </h3>
                    <p className="opacity-40 text-sm mt-2">Start assessments from candidate profiles</p>
                </div>
            ) : (
                <div className="card shadow-xl overflow-hidden border-none p-0">
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse">
                            <thead>
                                <tr className="bg-slate-500/5">
                                    <th className="text-left p-4 text-[10px] font-black uppercase tracking-widest opacity-60">Candidate</th>
                                    <th className="text-left p-4 text-[10px] font-black uppercase tracking-widest opacity-60">Job</th>
                                    <th className="text-center p-4 text-[10px] font-black uppercase tracking-widest opacity-60">Round 1</th>
                                    <th className="text-center p-4 text-[10px] font-black uppercase tracking-widest opacity-60">Round 2</th>
                                    <th className="text-center p-4 text-[10px] font-black uppercase tracking-widest opacity-60">Round 3</th>
                                    <th className="text-center p-4 text-[10px] font-black uppercase tracking-widest opacity-60">Status</th>
                                    <th className="text-right p-4 text-[10px] font-black uppercase tracking-widest opacity-60">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-500/5">
                                {assessments.map((assessment) => (
                                    <tr key={assessment._id} className="hover:bg-slate-500/[0.02]">
                                        <td className="p-4">
                                            <Link href={`/candidates/${assessment.candidate._id}`} className="font-bold text-sm hover:text-blue-600">
                                                {assessment.candidate.name}
                                            </Link>
                                            <p className="text-[10px] opacity-40">{assessment.candidate.email}</p>
                                        </td>
                                        <td className="p-4">
                                            <span className="text-xs font-bold">{assessment.job?.title || 'N/A'}</span>
                                        </td>
                                        <td className="p-4 text-center">
                                            {assessment.round1?.percentage !== undefined ? (
                                                <div className="flex flex-col items-center gap-1">
                                                    <span className={`text-lg font-black ${assessment.round1.passed || assessment.overrideRound1 ? 'text-green-600' : 'text-red-600'}`}>
                                                        {assessment.round1.percentage}%
                                                    </span>
                                                    {assessment.overrideRound1 && (
                                                        <span className="text-[8px] bg-yellow-500/10 text-yellow-600 px-2 py-0.5 rounded font-black">OVERRIDE</span>
                                                    )}
                                                    {!assessment.round1.passed && !assessment.overrideRound1 && assessment.round1.percentage > 0 && (
                                                        <button
                                                            onClick={() => handleOverride(assessment._id, 'round1')}
                                                            className="text-[8px] bg-blue-500/10 text-blue-600 px-2 py-0.5 rounded font-black hover:bg-blue-500/20"
                                                        >
                                                            OVERRIDE
                                                        </button>
                                                    )}
                                                </div>
                                            ) : (
                                                <Clock className="w-4 h-4 mx-auto opacity-20" />
                                            )}
                                        </td>
                                        <td className="p-4 text-center">
                                            {assessment.round2?.percentage !== undefined && assessment.round2.percentage > 0 ? (
                                                <div className="flex flex-col items-center gap-1">
                                                    <span className={`text-lg font-black ${assessment.round2.passed || assessment.overrideRound2 ? 'text-green-600' : 'text-red-600'}`}>
                                                        {assessment.round2.percentage}%
                                                    </span>
                                                    {assessment.overrideRound2 && (
                                                        <span className="text-[8px] bg-yellow-500/10 text-yellow-600 px-2 py-0.5 rounded font-black">OVERRIDE</span>
                                                    )}
                                                    {!assessment.round2.passed && !assessment.overrideRound2 && assessment.round2.percentage > 0 && (
                                                        <button
                                                            onClick={() => handleOverride(assessment._id, 'round2')}
                                                            className="text-[8px] bg-blue-500/10 text-blue-600 px-2 py-0.5 rounded font-black hover:bg-blue-500/20"
                                                        >
                                                            OVERRIDE
                                                        </button>
                                                    )}
                                                </div>
                                            ) : (
                                                <span className="text-[10px] opacity-30">—</span>
                                            )}
                                        </td>
                                        <td className="p-4 text-center">
                                            {assessment.round3?.passed !== undefined ? (
                                                assessment.round3.passed ? (
                                                    <CheckCircle className="w-5 h-5 mx-auto text-green-600" />
                                                ) : (
                                                    <XCircle className="w-5 h-5 mx-auto text-red-600" />
                                                )
                                            ) : (
                                                <span className="text-[10px] opacity-30">—</span>
                                            )}
                                        </td>
                                        <td className="p-4 text-center">
                                            <span className={`text-[9px] font-black px-2 py-1 rounded uppercase ${getStatusBadge(assessment.status)}`}>
                                                {assessment.status.replace(/_/g, ' ')}
                                            </span>
                                        </td>
                                        <td className="p-4 text-right">
                                            <div className="flex gap-2 justify-end">
                                                {/* Manual Interview button - always available */}
                                                <button
                                                    onClick={() => handleMoveToManualInterview(assessment.candidate._id, assessment.candidate.name, assessment._id)}
                                                    disabled={actionLoading === assessment._id || assessment.status === 'MANUAL_INTERVIEW'}
                                                    className={`p-2 rounded-lg transition-all ${assessment.status === 'MANUAL_INTERVIEW'
                                                        ? 'bg-green-500/10 text-green-600'
                                                        : 'bg-purple-500/10 text-purple-600 hover:bg-purple-500/20'
                                                        } disabled:opacity-50`}
                                                    title={assessment.status === 'MANUAL_INTERVIEW' ? "Invitation Already Sent" : "Move to Manual Interview & Send Invitation"}
                                                >
                                                    {actionLoading === assessment._id ? (
                                                        <div className="w-4 h-4 border-2 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
                                                    ) : assessment.status === 'MANUAL_INTERVIEW' ? (
                                                        <Mail className="w-4 h-4" />
                                                    ) : (
                                                        <MessageSquare className="w-4 h-4" />
                                                    )}
                                                </button>

                                                {/* Hire button - only for completed assessments with pending decision */}
                                                {assessment.status === 'COMPLETED' && assessment.finalDecision === 'PENDING' && (
                                                    <button
                                                        onClick={() => handleFinalDecision(assessment._id, 'HIRED')}
                                                        className="p-2 rounded-lg bg-green-500/10 text-green-600 hover:bg-green-500/20 transition-all"
                                                        title="Hire"
                                                    >
                                                        <CheckCircle className="w-4 h-4" />
                                                    </button>
                                                )}

                                                {/* Reject button - always available */}
                                                <button
                                                    onClick={() => handleRejectCandidate(assessment.candidate._id)}
                                                    className="p-2 rounded-lg bg-red-500/10 text-red-600 hover:bg-red-500/20 transition-all"
                                                    title="Reject Candidate"
                                                >
                                                    <XCircle className="w-4 h-4" />
                                                </button>
                                            </div>

                                            {/* Show final decision badge if already decided */}
                                            {assessment.finalDecision !== 'PENDING' && (
                                                <span className={`text-[9px] font-black px-2 py-1 rounded mt-2 inline-block ${assessment.finalDecision === 'HIRED' ? 'bg-green-500/20 text-green-600' : 'bg-red-500/20 text-red-600'}`}>
                                                    {assessment.finalDecision}
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Config Modal */}
            {showConfig && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
                    <div className="bg-slate-800 rounded-2xl p-8 w-full max-w-md shadow-2xl"
                        style={{ background: 'var(--surface)', border: '1px solid var(--surface-border)' }}>
                        <h3 className="text-xl font-black mb-6 uppercase tracking-tight" style={{ color: 'var(--text)' }}>
                            Assessment Config
                        </h3>

                        <div className="space-y-4">
                            <div>
                                <label className="input-label">Round 1 Pass Percentage</label>
                                <input
                                    type="number"
                                    value={config.round1PassPercentage}
                                    onChange={(e) => setConfig({ ...config, round1PassPercentage: parseInt(e.target.value) })}
                                    className="input w-full"
                                    min={0}
                                    max={100}
                                />
                            </div>
                            <div>
                                <label className="input-label">Round 2 Pass Percentage</label>
                                <input
                                    type="number"
                                    value={config.round2PassPercentage}
                                    onChange={(e) => setConfig({ ...config, round2PassPercentage: parseInt(e.target.value) })}
                                    className="input w-full"
                                    min={0}
                                    max={100}
                                />
                            </div>
                            <div>
                                <label className="input-label">Round 1 Questions</label>
                                <input
                                    type="number"
                                    value={config.round1QuestionCount}
                                    onChange={(e) => setConfig({ ...config, round1QuestionCount: parseInt(e.target.value) })}
                                    className="input w-full"
                                    min={5}
                                    max={50}
                                />
                            </div>
                            <div>
                                <label className="input-label">Round 2 Questions</label>
                                <input
                                    type="number"
                                    value={config.round2QuestionCount}
                                    onChange={(e) => setConfig({ ...config, round2QuestionCount: parseInt(e.target.value) })}
                                    className="input w-full"
                                    min={5}
                                    max={50}
                                />
                            </div>
                        </div>

                        <div className="flex gap-4 mt-8">
                            <button onClick={() => setShowConfig(null)} className="btn btn-secondary flex-1">
                                Cancel
                            </button>
                            <button onClick={saveConfig} className="btn btn-primary flex-1">
                                Save Config
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Schedule Interview Modal */}
            {scheduleModal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
                    <div className="bg-slate-800 rounded-2xl p-8 w-full max-w-md shadow-2xl"
                        style={{ background: 'var(--surface)', border: '1px solid var(--surface-border)' }}>
                        <h3 className="text-xl font-black mb-6 uppercase tracking-tight" style={{ color: 'var(--text)' }}>
                            📅 Schedule Interview
                        </h3>

                        <p className="text-sm opacity-60 mb-6">
                            Scheduling interview for <strong className="text-white">{scheduleModal.candidateName}</strong>
                        </p>

                        <div className="space-y-4">
                            <div>
                                <label className="input-label">Interview Date</label>
                                <input
                                    type="date"
                                    value={scheduleData.date}
                                    onChange={(e) => setScheduleData({ ...scheduleData, date: e.target.value })}
                                    min={new Date().toISOString().split('T')[0]}
                                    className="input w-full"
                                />
                            </div>
                            <div>
                                <label className="input-label">Interview Time</label>
                                <input
                                    type="time"
                                    value={scheduleData.time}
                                    onChange={(e) => setScheduleData({ ...scheduleData, time: e.target.value })}
                                    className="input w-full"
                                />
                            </div>
                        </div>

                        <div className="flex gap-4 mt-8">
                            <button
                                onClick={() => setScheduleModal(null)}
                                className="btn btn-secondary flex-1"
                                disabled={actionLoading === scheduleModal.assessmentId}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleScheduleInterview}
                                className="btn btn-primary flex-1 flex items-center justify-center gap-2"
                                disabled={actionLoading === scheduleModal.assessmentId}
                            >
                                {actionLoading === scheduleModal.assessmentId ? (
                                    <>
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                        Sending...
                                    </>
                                ) : (
                                    <>
                                        ✉️ Schedule & Send Email
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
