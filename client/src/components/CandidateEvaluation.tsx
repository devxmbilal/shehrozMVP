import React, { useRef, useState, useMemo } from 'react';
import {
    Upload,
    Linkedin,
    Mail,
    Trash2,
    ChevronDown,
    Search,
    Brain,
    AlertCircle,
    CheckCircle2,
    Loader2,
    FileText,
    Bot,
    User,
    Users,
    Clock,
    XCircle,
    Filter
} from 'lucide-react';
import { candidatesApi, interviewsApi } from '@/lib/api';
import { Job, Candidate } from '@/types';
import ComparisonChart from '@/components/ComparisonChart';
import CandidateAnalysisDisplay from './CandidateAnalysisDisplay';
import InterviewInviteModal from './InterviewInviteModal';
import CandidateInterviewStatus from './CandidateInterviewStatus';

interface CandidateEvaluationProps {
    job?: Job;
    initialCandidates?: Candidate[];
    // For use when job is not yet saved
    jobDescription?: string;
    jobTitle?: string;
}

type ImportSource = 'linkedin' | 'email';
type UploadStatus = 'pending' | 'uploading' | 'parsing' | 'evaluating' | 'completed' | 'error';

interface localCandidate extends Partial<Candidate> {
    localId: string;
    file?: File;
    status: UploadStatus;
    error?: string;
    progress?: number;
}

export default function CandidateEvaluation({ job, initialCandidates = [], jobDescription: propJobDescription, jobTitle: propJobTitle }: CandidateEvaluationProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [importSource, setImportSource] = useState<ImportSource>('linkedin');
    const [localCandidates, setLocalCandidates] = useState<localCandidate[]>([]);
    const [expandedCandidateId, setExpandedCandidateId] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [serverCandidates, setServerCandidates] = useState<Candidate[]>(initialCandidates);
    const [activeStageFilter, setActiveStageFilter] = useState<string>('ALL');

    // Modal states
    const [showInviteModal, setShowInviteModal] = useState(false);
    const [selectedCandidateForInvite, setSelectedCandidateForInvite] = useState<Candidate | null>(null);
    const [actionLoading, setActionLoading] = useState<string | null>(null); // candidateId being processed

    // Derive title and description from job or props
    const jobTitle = job?.title || propJobTitle || '';
    const jobDescription = job?.description || propJobDescription || '';
    const jobId = job?._id || null;
    const hasJobData = Boolean(jobDescription);

    // Stage filter tabs
    const stageTabs = [
        { id: 'ALL', label: 'All', icon: Users, count: serverCandidates.length },
        { id: 'SOURCING', label: 'New', icon: Search, count: serverCandidates.filter(c => c.stage === 'SOURCING').length },
        { id: 'SCREENING', label: 'Screening', icon: Filter, count: serverCandidates.filter(c => c.stage === 'SCREENING').length },
        { id: 'AI_INTERVIEW', label: 'AI Interview', icon: Bot, count: serverCandidates.filter(c => c.stage === 'AI_INTERVIEW').length },
        { id: 'MANUAL_INTERVIEW', label: 'Manual', icon: User, count: serverCandidates.filter(c => c.stage === 'MANUAL_INTERVIEW').length },
        { id: 'SELECTED', label: 'Selected', icon: CheckCircle2, count: serverCandidates.filter(c => c.stage === 'SELECTED').length },
    ];

    // Combine server candidates and local pending ones, filtered by stage
    const allCandidates = useMemo(() => {
        const serverMapped = serverCandidates
            .filter(c => activeStageFilter === 'ALL' || c.stage === activeStageFilter)
            .map(c => ({
                ...c,
                localId: c._id,
                status: 'completed' as const
            }));
        return [...localCandidates, ...serverMapped];
    }, [localCandidates, serverCandidates, activeStageFilter]);

    const handleFileDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        handleFiles(e.dataTransfer.files);
    };

    const handleFiles = (files: FileList | null) => {
        if (!files) return;
        const newFiles = Array.from(files).map(file => ({
            localId: Math.random().toString(36).substr(2, 9),
            file,
            name: file.name,
            status: 'pending' as const,
        }));
        setLocalCandidates(prev => [...newFiles, ...prev]);
    };

    const handleDeleteLocal = (localId: string) => {
        setLocalCandidates(prev => prev.filter(c => c.localId !== localId));
    };

    const handleEvaluate = async (cand: localCandidate) => {
        if (!cand.file || !hasJobData) return;

        setLocalCandidates(prev => prev.map(c =>
            c.localId === cand.localId ? { ...c, status: 'uploading' } : c
        ));

        try {
            const formData = new FormData();
            formData.append('file', cand.file);

            if (jobId) {
                // Existing job - use the standard flow
                formData.append('jobId', jobId);

                // 1. Upload
                const uploadRes = await candidatesApi.upload(formData);
                const newCandidate = uploadRes.data.candidate;

                setLocalCandidates(prev => prev.map(c =>
                    c.localId === cand.localId ? { ...c, status: 'evaluating', _id: newCandidate._id } : c
                ));

                // 2. Analyze
                const analyzeRes = await candidatesApi.analyze(newCandidate._id);
                const analyzedCandidate = analyzeRes.data.candidate;

                // 3. Move to server list and remove from local
                setServerCandidates(prev => [analyzedCandidate, ...prev]);
                setLocalCandidates(prev => prev.filter(c => c.localId !== cand.localId));
            } else {
                // No saved job yet - analyze directly with job description
                formData.append('jobDescription', jobDescription);
                formData.append('jobTitle', jobTitle);

                setLocalCandidates(prev => prev.map(c =>
                    c.localId === cand.localId ? { ...c, status: 'evaluating' } : c
                ));

                // Use the direct analysis endpoint
                const analyzeRes = await candidatesApi.analyzeWithDescription(formData);
                const analyzedCandidate = analyzeRes.data.candidate;

                // Move to server list (these will be local only until job is saved)
                setServerCandidates(prev => [analyzedCandidate, ...prev]);
                setLocalCandidates(prev => prev.filter(c => c.localId !== cand.localId));
            }

        } catch (err: any) {
            setLocalCandidates(prev => prev.map(c =>
                c.localId === cand.localId ? {
                    ...c,
                    status: 'error',
                    error: err.response?.data?.error || 'Processing failed'
                } : c
            ));
        }
    };


    const handleSelectOfficial = async (candidateId: string) => {
        try {
            setActionLoading(candidateId);
            await candidatesApi.updateStage(candidateId, 'SCREENING');
            // Update local state to reflect the stage change
            setServerCandidates(prev => prev.map(c =>
                c._id === candidateId ? { ...c, stage: 'SCREENING' as any } : c
            ));
        } catch (error: any) {
            console.error('Failed to select candidate:', error);
            alert('Failed to update candidate stage');
        } finally {
            setActionLoading(null);
        }
    };

    const handleSelectCandidate = (candidate: Candidate) => {
        // Open invite modal when selecting
        setSelectedCandidateForInvite(candidate);
        setShowInviteModal(true);
    };

    const handleRejectCandidate = async (candidate: Candidate) => {
        try {
            setActionLoading(candidate._id);
            await candidatesApi.updateStage(candidate._id, 'REJECTED');
            // Remove from list or mark as rejected
            setServerCandidates(prev => prev.filter(c => c._id !== candidate._id));
        } catch (error: any) {
            console.error('Failed to reject candidate:', error);
            alert('Failed to reject candidate');
        } finally {
            setActionLoading(null);
        }
    };

    const handleSendInvite = async (candidateId: string, email: string, interviewType: 'AI' | 'MANUAL') => {
        try {
            setActionLoading(candidateId);

            // Update candidate stage based on interview type
            const newStage = interviewType === 'AI' ? 'AI_INTERVIEW' : 'MANUAL_INTERVIEW';
            await candidatesApi.updateStage(candidateId, newStage);

            // Create interview record
            if (jobId) {
                await interviewsApi.create({
                    candidateId,
                    scheduledAt: new Date().toISOString(),
                });
            }

            // Update local state
            setServerCandidates(prev => prev.map(c =>
                c._id === candidateId ? { ...c, stage: newStage as any, email } : c
            ));

            setShowInviteModal(false);
            setSelectedCandidateForInvite(null);
            alert(`Interview invitation sent to ${email}!`);
        } catch (error: any) {
            console.error('Failed to send invite:', error);
            alert('Failed to send interview invitation');
        } finally {
            setActionLoading(null);
        }
    };

    const handleMoveToManual = async (candidateId: string) => {
        try {
            setActionLoading(candidateId);
            await candidatesApi.updateStage(candidateId, 'MANUAL_INTERVIEW');
            setServerCandidates(prev => prev.map(c =>
                c._id === candidateId ? { ...c, stage: 'MANUAL_INTERVIEW' as any } : c
            ));
        } catch (error: any) {
            console.error('Failed to move to manual interview:', error);
            alert('Failed to move candidate to manual interview');
        } finally {
            setActionLoading(null);
        }
    };

    const handleEvaluateAll = () => {
        const pending = localCandidates.filter(c => c.status === 'pending');
        pending.forEach(handleEvaluate);
    };

    const pendingCount = localCandidates.filter(c => c.status === 'pending').length;
    const processingCount = localCandidates.filter(c => ['uploading', 'parsing', 'evaluating'].includes(c.status)).length;

    return (
        <div className="space-y-8 animate-fadeIn">
            {/* Header Section */}
            <div className="space-y-3">
                <h2 className="text-3xl font-black uppercase tracking-tight flex items-center gap-4">
                    <div className="w-1.5 h-8 bg-gradient-to-b from-blue-600 to-indigo-600 rounded-full shadow-[0_0_10px_rgba(37,99,235,0.4)]"></div>
                    High-Fidelity Evaluation
                </h2>

                <p className="text-sm font-medium italic opacity-60 flex items-center gap-2 flex-wrap">
                    {jobTitle ? (
                        <>
                            Scanning candidates for:
                            <span className="p-1 px-3 bg-blue-600/10 text-blue-600 not-italic font-black rounded-lg border border-blue-600/10">
                                {jobTitle}
                            </span>
                        </>
                    ) : (
                        'Generate a job description to begin evaluation'
                    )}
                </p>
            </div>

            {/* Stage Filter Tabs */}
            {serverCandidates.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {stageTabs.map(tab => {
                        const TabIcon = tab.icon;
                        const isActive = activeStageFilter === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveStageFilter(tab.id)}
                                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${isActive
                                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                                    : 'bg-slate-500/10 border border-slate-500/10 opacity-60 hover:opacity-100'
                                    }`}
                            >
                                <TabIcon className="w-4 h-4" />
                                {tab.label}
                                {tab.count > 0 && (
                                    <span className={`px-1.5 py-0.5 rounded-md text-[8px] ${isActive ? 'bg-white/20' : 'bg-slate-500/20'
                                        }`}>
                                        {tab.count}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Import Source Selector */}
            <div className="bg-slate-500/[0.03] p-6 sm:p-10 rounded-[2.5rem] border border-slate-500/10 shadow-inner relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/5 rounded-full blur-[100px] -mr-32 -mt-32"></div>

                {/* Ingestion Channels Label */}
                <h3 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-30 mb-6">Ingestion Channels</h3>

                {/* Channel Buttons - Now with better wrapping */}
                <div className="flex flex-wrap gap-3 mb-10">
                    <button
                        onClick={() => setImportSource('linkedin')}
                        className={`flex items-center gap-3 px-6 py-4 rounded-xl transition-all text-[10px] font-black uppercase tracking-widest whitespace-nowrap ${importSource === 'linkedin'
                            ? 'bg-blue-600 text-white shadow-2xl shadow-blue-600/30 ring-1 ring-white/20 scale-105'
                            : 'bg-slate-500/5 border border-slate-500/10 opacity-60 hover:opacity-100 hover:bg-slate-500/10'
                            }`}
                    >
                        <Linkedin className="w-4 h-4" /> Personnel Radar
                    </button>
                    <button
                        onClick={() => setImportSource('email')}
                        className={`flex items-center gap-3 px-6 py-4 rounded-xl transition-all text-[10px] font-black uppercase tracking-widest whitespace-nowrap ${importSource === 'email'
                            ? 'bg-emerald-600 text-white shadow-2xl shadow-emerald-600/30 ring-1 ring-white/20 scale-105'
                            : 'bg-slate-500/5 border border-slate-500/10 opacity-60 hover:opacity-100 hover:bg-slate-500/10'
                            }`}
                    >
                        <Mail className="w-4 h-4" /> Direct Terminal
                    </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mb-10">
                    <div className="space-y-5 order-2 md:order-1">
                        <h4 className="text-[10px] font-black uppercase tracking-widest opacity-20 italic">Instructions Protocol</h4>
                        {importSource === 'linkedin' ? (
                            <ol className="space-y-4">
                                <li className="flex gap-4 text-xs font-bold opacity-70 leading-relaxed">
                                    <div className="w-6 h-6 rounded-lg bg-blue-600/10 text-blue-600 flex items-center justify-center flex-shrink-0 text-[10px] font-black">01</div>
                                    <span className="flex-1">Extract your talent pool from LinkedIn Recruiter to PDF format.</span>
                                </li>
                                <li className="flex gap-4 text-xs font-bold opacity-70 leading-relaxed">
                                    <div className="w-6 h-6 rounded-lg bg-blue-600/10 text-blue-600 flex items-center justify-center flex-shrink-0 text-[10px] font-black">02</div>
                                    <span className="flex-1">Deploy candidate records into the neural ingestion zone.</span>
                                </li>
                            </ol>
                        ) : (
                            <ol className="space-y-4">
                                <li className="flex gap-4 text-xs font-bold opacity-70 leading-relaxed">
                                    <div className="w-6 h-6 rounded-lg bg-emerald-600/10 text-emerald-600 flex items-center justify-center flex-shrink-0 text-[10px] font-black">01</div>
                                    <span className="flex-1">Archive all CV attachments from high-value candidate transmissions.</span>
                                </li>
                                <li className="flex gap-4 text-xs font-bold opacity-70 leading-relaxed">
                                    <div className="w-6 h-6 rounded-lg bg-emerald-600/10 text-emerald-600 flex items-center justify-center flex-shrink-0 text-[10px] font-black">02</div>
                                    <span className="flex-1">Batch ingest selected documents for comparative analysis.</span>
                                </li>
                            </ol>
                        )}
                    </div>

                    {/* Dropzone */}
                    <div
                        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={handleFileDrop}
                        onClick={() => fileInputRef.current?.click()}
                        className={`relative group h-full min-h-[180px] rounded-[2rem] border-2 border-dashed transition-all flex flex-col items-center justify-center cursor-pointer overflow-hidden order-1 md:order-2 ${isDragging
                            ? 'border-blue-500 bg-blue-500/10'
                            : 'border-slate-500/10 bg-slate-500/5 hover:border-blue-500/30 hover:bg-slate-500/[0.08]'
                            }`}
                    >
                        <div className="absolute inset-0 bg-gradient-to-tr from-blue-600/10 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                        <div className={`p-4 rounded-2xl bg-slate-500/5 mb-4 group-hover:scale-110 transition-transform ${isDragging ? 'rotate-12 bg-blue-500/20' : ''}`}>
                            <Upload className={`w-8 h-8 ${isDragging ? 'text-blue-500' : 'opacity-40'}`} />
                        </div>
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40 group-hover:opacity-100 px-6 text-center leading-loose max-w-[200px]">
                            {isDragging ? 'Initiate Link' : 'Drop Records or Click to Transmit'}
                        </p>
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={(e) => handleFiles(e.target.files)}
                            className="hidden"
                            multiple
                            accept=".pdf,.docx,.doc,.txt"
                        />
                    </div>
                </div>
            </div>

            {/* Action Bar */}
            {(pendingCount > 0 || processingCount > 0) && (
                <div className="flex gap-4 animate-fadeIn">
                    <button
                        onClick={handleEvaluateAll}
                        disabled={pendingCount === 0 || processingCount > 0}
                        className="flex-1 p-6 sm:p-8 rounded-[2rem] bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 bg-[length:200%_auto] hover:bg-right transition-all font-black uppercase text-[10px] sm:text-xs tracking-[0.3em] shadow-2xl shadow-blue-600/40 flex items-center justify-center gap-4 text-white hover:scale-[1.01] active:scale-[0.98]"
                    >
                        {processingCount > 0 ? (
                            <>
                                <Loader2 className="w-5 h-5 animate-spin" /> Synthesizing...
                            </>
                        ) : (
                            <>
                                <Brain className="w-5 h-5" /> Execute Intelligence Scan ({pendingCount})
                            </>
                        )}
                    </button>
                </div>
            )}

            {/* comparison Chart */}
            {serverCandidates.length > 0 && (
                <div className="animate-fadeIn">
                    <ComparisonChart candidates={serverCandidates} />
                </div>
            )}

            {/* Candidate List */}
            <div className="space-y-6">
                <div className="flex items-center justify-between px-2">
                    <h3 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-30">Active Evaluations</h3>
                    <span className="text-[10px] font-black opacity-20 italic hidden sm:inline">{allCandidates.length} Total Identified</span>
                </div>

                {allCandidates.map((cand) => (
                    <div key={cand.localId} className="group">
                        <div
                            className={`p-6 sm:p-8 rounded-[2rem] border transition-all cursor-pointer flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-6 relative overflow-hidden ${expandedCandidateId === cand.localId
                                ? 'bg-slate-500/10 border-blue-500/30 shadow-2xl ring-1 ring-blue-500/20'
                                : 'bg-slate-500/[0.02] border-slate-500/10 hover:border-blue-500/20 hover:bg-slate-500/[0.04]'
                                }`}
                            onClick={() => cand.status === 'completed' && setExpandedCandidateId(expandedCandidateId === cand.localId ? null : cand.localId)}
                        >
                            {/* Status indicator on the left side of completed cards */}
                            {cand.status === 'completed' && (
                                <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-blue-600 to-indigo-600 opacity-60 group-hover:opacity-100 transition-opacity"></div>
                            )}

                            <div className="flex items-center gap-4 sm:gap-8 flex-1 min-w-0">
                                <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-110 ${cand.status === 'completed' ? 'bg-blue-600/10 border border-blue-600/20' :
                                    cand.status === 'error' ? 'bg-red-500/10 border border-red-500/20' :
                                        'bg-slate-500/5'
                                    }`}>
                                    {cand.status === 'completed' ? (
                                        <div className="text-blue-600 font-black text-xs sm:text-sm tracking-tighter">{(cand.compatibilityScore || 0)}%</div>
                                    ) : cand.status === 'error' ? (
                                        <AlertCircle className="w-5 h-5 sm:w-6 sm:h-6 text-red-500" />
                                    ) : (
                                        <div className="relative">
                                            <Loader2 className="w-5 h-5 sm:w-6 sm:h-6 animate-spin text-blue-600" />
                                            <div className="absolute inset-0 bg-blue-600/20 blur-lg animate-pulse rounded-full"></div>
                                        </div>
                                    )}
                                </div>

                                <div className="flex-1 min-w-0">
                                    <h4 className="font-black uppercase text-sm sm:text-base tracking-tight truncate mb-1" style={{ color: 'var(--text)' }}>
                                        {cand.name || ('file' in cand ? cand.file?.name : 'Initializing Node...')}
                                    </h4>
                                    <div className="flex flex-wrap items-center gap-2 sm:gap-4">
                                        <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest ${cand.status === 'completed' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' :
                                            cand.status === 'error' ? 'bg-red-500 text-white' :
                                                'bg-slate-500/20 text-slate-500'
                                            }`}>
                                            <div className={`w-1 h-1 rounded-full ${cand.status === 'completed' ? 'bg-white animate-pulse' : 'bg-current opacity-40'}`}></div>
                                            {cand.status}
                                        </div>
                                        {('error' in cand && cand.error) && (
                                            <span className="text-[9px] font-bold text-red-500 italic truncate opacity-70">
                                                !! {cand.error}
                                            </span>
                                        )}
                                        {cand.status === 'completed' && (
                                            <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-widest opacity-30 italic">Validated Response</span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-end gap-3 sm:gap-6 mt-4 lg:mt-0">
                                {cand.status === 'pending' && (
                                    <div className="flex items-center gap-3 w-full sm:w-auto">
                                        <button
                                            onClick={(e) => { e.stopPropagation(); handleEvaluate(cand); }}
                                            className="flex-1 sm:flex-none p-3 sm:p-4 px-6 sm:px-8 rounded-2xl bg-blue-600 text-white text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-blue-600/30 hover:scale-105 active:scale-95 transition-all"
                                        >
                                            Evaluate Node
                                        </button>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); handleDeleteLocal(cand.localId); }}
                                            className="p-3 sm:p-3.5 hover:bg-red-500 text-slate-500 hover:text-white rounded-xl transition-all border border-transparent hover:border-white/10"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                )}
                                {cand.status === 'completed' && (
                                    <div className="flex items-center gap-3 sm:gap-6 w-full sm:w-auto justify-between sm:justify-end">
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                if (cand._id) handleSelectOfficial(cand._id);
                                            }}
                                            className="flex-1 sm:flex-none p-3 sm:p-4 px-6 sm:px-8 rounded-2xl bg-emerald-600/10 text-emerald-600 hover:bg-emerald-600 hover:text-white transition-all text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] border border-emerald-600/30 hover:shadow-2xl hover:shadow-emerald-600/30 hover:scale-105 active:scale-95"
                                        >
                                            🚀 Promote Entity
                                        </button>
                                        <div className={`p-2 rounded-xl bg-slate-500/5 transition-all ${expandedCandidateId === cand.localId ? 'rotate-180 bg-blue-600/10' : 'group-hover:bg-blue-600/5'}`}>
                                            <ChevronDown className={`w-4 h-4 sm:w-5 sm:h-5 ${expandedCandidateId === cand.localId ? 'text-blue-600' : 'opacity-40'}`} />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Expanded Detail */}
                        {expandedCandidateId === cand.localId && cand.status === 'completed' && (
                            <div className="mt-6 sm:mt-8 p-6 sm:p-10 bg-slate-500/[0.04] rounded-[2.5rem] border border-blue-500/20 animate-slideDown overflow-hidden shadow-2xl relative">
                                <div className="absolute top-0 right-0 p-8 opacity-5 hidden sm:block">
                                    <Brain className="w-32 h-32" />
                                </div>

                                {/* Show Interview Status for candidates in interview stages */}
                                {(cand.stage === 'AI_INTERVIEW' || cand.stage === 'MANUAL_INTERVIEW') && (
                                    <div className="mb-8">
                                        <CandidateInterviewStatus
                                            candidate={cand as Candidate}
                                            onMoveToManual={cand.stage === 'AI_INTERVIEW' ? handleMoveToManual : undefined}
                                            isLoading={actionLoading === cand._id}
                                        />
                                    </div>
                                )}

                                <CandidateAnalysisDisplay
                                    candidate={cand as Candidate}
                                    onSelect={handleSelectCandidate}
                                    onReject={handleRejectCandidate}
                                    isLoading={actionLoading === cand._id}
                                    showActions={cand.stage !== 'AI_INTERVIEW' && cand.stage !== 'MANUAL_INTERVIEW' && cand.stage !== 'SELECTED' && cand.stage !== 'REJECTED'}
                                />
                            </div>
                        )}
                    </div>
                ))}

                {allCandidates.length === 0 && (
                    <div className="text-center py-24 sm:py-32 border-2 border-dashed border-slate-500/10 rounded-[3rem] bg-slate-500/[0.01]">
                        <div className="w-16 h-16 sm:w-20 sm:h-20 bg-slate-500/5 rounded-full flex items-center justify-center mx-auto mb-8 relative">
                            <FileText className="w-8 h-8 sm:w-10 sm:h-10 opacity-10" />
                            <div className="absolute inset-0 border border-slate-500/10 rounded-full animate-ping opacity-20"></div>
                        </div>
                        <h4 className="text-lg sm:text-xl font-black uppercase tracking-widest opacity-20 mb-3">Void Detected</h4>
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-10 italic">Intelligence repository awaiting document transmission</p>
                    </div>
                )}
            </div>

            {/* Interview Invite Modal */}
            <InterviewInviteModal
                isOpen={showInviteModal}
                onClose={() => { setShowInviteModal(false); setSelectedCandidateForInvite(null); }}
                onSend={handleSendInvite}
                candidate={selectedCandidateForInvite}
                jobTitle={jobTitle}
                isLoading={actionLoading !== null}
            />
        </div>
    );
}
