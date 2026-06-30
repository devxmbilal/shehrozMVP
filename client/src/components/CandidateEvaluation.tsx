import React, { useRef, useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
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
    Filter,
    ArrowUpDown,
    CheckSquare,
    Square,
    X
} from 'lucide-react';
import { candidatesApi, interviewsApi, assessmentApi, companyApi } from '@/lib/api';
import { Job, Candidate } from '@/types';
import ComparisonChart from '@/components/ComparisonChart';
import CandidateAnalysisDisplay from './CandidateAnalysisDisplay';
import InterviewInviteModal from './InterviewInviteModal';
import CandidateInterviewStatus from './CandidateInterviewStatus';
import CandidateCard from './CandidateCard';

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
    const router = useRouter();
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

    // Search, Sort, and Bulk Selection states
    const [searchQuery, setSearchQuery] = useState('');
    const [sortBy, setSortBy] = useState<'score' | 'name' | 'date'>('score');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
    const [selectedCandidates, setSelectedCandidates] = useState<string[]>([]);
    const [bulkActionLoading, setBulkActionLoading] = useState(false);
    const [usagePreview, setUsagePreview] = useState<any | null>(null);
    const [usageLoading, setUsageLoading] = useState(false);

    // Derive title and description from job or props
    const jobTitle = job?.title || propJobTitle || '';
    const jobDescription = job?.description || propJobDescription || '';
    const jobId = job?._id || null;
    const hasJobData = Boolean(jobDescription);

    useEffect(() => {
        if (jobId) return;
        const fetchUsage = async () => {
            setUsageLoading(true);
            try {
                const res = await companyApi.usage();
                setUsagePreview(res.data);
            } catch (error) {
                setUsagePreview(null);
            } finally {
                setUsageLoading(false);
            }
        };
        fetchUsage();
    }, [jobId]);

    // Stage filter tabs
    const stageTabs = [
        { id: 'ALL', label: 'All', icon: Users, count: serverCandidates.length },
        { id: 'SOURCING', label: 'New', icon: Search, count: serverCandidates.filter(c => c.stage === 'SOURCING').length },
        { id: 'SCREENING', label: 'Screening', icon: Filter, count: serverCandidates.filter(c => c.stage === 'SCREENING').length },
        { id: 'AI_INTERVIEW', label: 'AI Interview', icon: Bot, count: serverCandidates.filter(c => c.stage === 'AI_INTERVIEW').length },
        { id: 'MANUAL_INTERVIEW', label: 'Manual', icon: User, count: serverCandidates.filter(c => c.stage === 'MANUAL_INTERVIEW').length },
        { id: 'SELECTED', label: 'Selected', icon: CheckCircle2, count: serverCandidates.filter(c => c.stage === 'SELECTED').length },
    ];

    // Combine server candidates and local pending ones, filtered by stage, search, and sorted
    const allCandidates = useMemo(() => {
        let serverMapped = serverCandidates
            .filter(c => activeStageFilter === 'ALL' || c.stage === activeStageFilter)
            .map(c => ({
                ...c,
                localId: c._id,
                status: 'completed' as const
            }));

        // Apply search filter
        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase();
            serverMapped = serverMapped.filter(c =>
                c.name?.toLowerCase().includes(query) ||
                c.email?.toLowerCase().includes(query)
            );
        }

        // Apply sorting
        serverMapped.sort((a, b) => {
            let comparison = 0;
            if (sortBy === 'score') {
                comparison = (a.compatibilityScore || 0) - (b.compatibilityScore || 0);
            } else if (sortBy === 'name') {
                comparison = (a.name || '').localeCompare(b.name || '');
            } else if (sortBy === 'date') {
                comparison = new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
            }
            return sortOrder === 'desc' ? -comparison : comparison;
        });

        return [...localCandidates, ...serverMapped];
    }, [localCandidates, serverCandidates, activeStageFilter, searchQuery, sortBy, sortOrder]);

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
            formData.append('cv', cand.file);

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
            const errorMessage = err.response?.data?.error || 'Processing failed';
            setLocalCandidates(prev => prev.map(c =>
                c.localId === cand.localId ? {
                    ...c,
                    status: 'error',
                    error: errorMessage
                } : c
            ));
            toast.error(errorMessage);
        }
    };


    const handleSelectOfficial = async (candidateId: string) => {
        try {
            setActionLoading(candidateId);

            // 1. Start AI Assessment (this moves stage to AI_INTERVIEW internally & generates questions)
            await assessmentApi.start(candidateId);

            // 2. Update local state to reflect the stage change immediately
            setServerCandidates(prev => prev.map(c =>
                c._id === candidateId ? { ...c, stage: 'AI_INTERVIEW' as any } : c
            ));

            // 3. Redirect to specific assessment results page for this candidate
            router.push(`/candidates/${candidateId}/assessment`);

        } catch (error: any) {
            console.error('Failed to promote candidate:', error);
            toast.error(error.response?.data?.error || 'Failed to start assessment');
            setServerCandidates(prev => prev.map(c =>
                c._id === candidateId ? {
                    ...c,
                    error: error.response?.data?.error || 'Failed to start assessment. Please try again.'
                } : c
            ));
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
            toast.success(`${candidate.name || 'Candidate'} rejected`);
        } catch (error: any) {
            console.error('Failed to reject candidate:', error);
            toast.error('Failed to reject candidate');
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
            toast.success(`Interview invitation sent to ${email}!`);
        } catch (error: any) {
            console.error('Failed to send invite:', error);
            toast.error('Failed to send interview invitation');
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
            toast.success('Candidate moved to Manual Interview');
        } catch (error: any) {
            console.error('Failed to move to manual interview:', error);
            toast.error('Failed to move candidate to manual interview');
        } finally {
            setActionLoading(null);
        }
    };

    // Bulk Selection Handlers
    const toggleCandidateSelection = (id: string) => {
        setSelectedCandidates(prev =>
            prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
        );
    };

    const toggleSelectAll = () => {
        const completedIds = allCandidates
            .filter(c => c.status === 'completed' && c._id)
            .map(c => c._id!);

        if (selectedCandidates.length === completedIds.length) {
            setSelectedCandidates([]);
        } else {
            setSelectedCandidates(completedIds);
        }
    };

    const handleBulkReject = async () => {
        if (selectedCandidates.length === 0) return;

        setBulkActionLoading(true);
        const toastId = toast.loading(`Rejecting ${selectedCandidates.length} candidates...`);

        try {
            await Promise.all(
                selectedCandidates.map(id => candidatesApi.updateStage(id, 'REJECTED'))
            );
            setServerCandidates(prev => prev.filter(c => !selectedCandidates.includes(c._id)));
            setSelectedCandidates([]);
            toast.success(`Successfully rejected ${selectedCandidates.length} candidates`, { id: toastId });
        } catch (error) {
            toast.error('Failed to reject some candidates', { id: toastId });
        } finally {
            setBulkActionLoading(false);
        }
    };

    const handleBulkPromote = async () => {
        if (selectedCandidates.length === 0) return;

        setBulkActionLoading(true);
        const toastId = toast.loading(`Promoting ${selectedCandidates.length} candidates...`);

        try {
            await Promise.all(
                selectedCandidates.map(id => assessmentApi.start(id))
            );
            setServerCandidates(prev => prev.map(c =>
                selectedCandidates.includes(c._id) ? { ...c, stage: 'AI_INTERVIEW' as any } : c
            ));
            const promotedIds = [...selectedCandidates];
            setSelectedCandidates([]);
            toast.success(`Successfully promoted ${promotedIds.length} candidates to AI Interview`, { id: toastId });
            
            // Redirect
            if (promotedIds.length === 1) {
                router.push(`/candidates/${promotedIds[0]}/assessment`);
            } else {
                router.push('/candidates');
            }
        } catch (error) {
            toast.error('Failed to promote some candidates', { id: toastId });
        } finally {
            setBulkActionLoading(false);
        }
    };

    const handleEvaluateAll = () => {
        const pending = localCandidates.filter(c => c.status === 'pending');
        pending.forEach(handleEvaluate);
        toast.success(`Started evaluation for ${pending.length} candidates`);
    };

    const pendingCount = localCandidates.filter(c => c.status === 'pending').length;
    const processingCount = localCandidates.filter(c => ['uploading', 'parsing', 'evaluating'].includes(c.status)).length;

    const formatLimit = (limit: number) => (limit === -1 ? 'Unlimited' : limit?.toString?.() || '0');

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

            {/* Usage Preview (Direct Analysis) */}
            {!jobId && (
                <div className="p-5 rounded-2xl border border-slate-500/10 bg-slate-500/[0.03]">
                    <div className="flex items-center justify-between flex-wrap gap-3">
                        <div>
                            <p className="text-[10px] font-black uppercase tracking-widest opacity-40">Direct Analysis Usage Preview</p>
                            <p className="text-sm font-bold mt-2 opacity-80">
                                Each direct analysis consumes 1 monthly CV analysis.
                            </p>
                        </div>
                        {usageLoading ? (
                            <span className="text-[10px] font-bold opacity-40">Loading usage…</span>
                        ) : usagePreview ? (
                            <div className="text-right">
                                <p className="text-xs font-bold opacity-60">Remaining This Month</p>
                                <p className="text-lg font-black">
                                    {formatLimit(usagePreview.remaining?.cvAnalysesThisMonth)} / {formatLimit(usagePreview.limits?.maxCandidatesPerMonth)}
                                </p>
                            </div>
                        ) : (
                            <span className="text-[10px] font-bold opacity-40">Usage unavailable</span>
                        )}
                    </div>
                </div>
            )}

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



            {/* comparison Chart */}
            {serverCandidates.length > 0 && (
                <div className="animate-fadeIn">
                    <ComparisonChart candidates={serverCandidates} />
                </div>
            )}

            {/* Candidate List */}
            <div className="space-y-6">
                {/* Search, Sort, and Bulk Actions Bar */}
                <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-4 p-4 bg-slate-500/5 rounded-2xl border border-slate-500/10">
                    {/* Search Input */}
                    <div className="relative flex-1">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 opacity-40" />
                        <input
                            type="text"
                            placeholder="Search by name or email..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-11 pr-4 py-3 bg-slate-500/10 border border-slate-500/10 rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                        />
                        {searchQuery && (
                            <button
                                onClick={() => setSearchQuery('')}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-500/20 rounded-lg transition-colors"
                            >
                                <X className="w-4 h-4 opacity-50" />
                            </button>
                        )}
                    </div>

                    {/* Sort Dropdown */}
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-widest opacity-40">Sort:</span>
                        <select
                            value={`${sortBy}-${sortOrder}`}
                            onChange={(e) => {
                                const [by, order] = e.target.value.split('-') as ['score' | 'name' | 'date', 'asc' | 'desc'];
                                setSortBy(by);
                                setSortOrder(order);
                            }}
                            className="px-4 py-2.5 border border-slate-500/10 rounded-xl text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer"
                            style={{
                                background: 'var(--surface)',
                                color: 'var(--text)',
                            }}
                        >
                            <option value="score-desc" style={{ background: 'var(--surface)', color: 'var(--text)' }}>Score ↓</option>
                            <option value="score-asc" style={{ background: 'var(--surface)', color: 'var(--text)' }}>Score ↑</option>
                            <option value="name-asc" style={{ background: 'var(--surface)', color: 'var(--text)' }}>Name A-Z</option>
                            <option value="name-desc" style={{ background: 'var(--surface)', color: 'var(--text)' }}>Name Z-A</option>
                            <option value="date-desc" style={{ background: 'var(--surface)', color: 'var(--text)' }}>Newest First</option>
                            <option value="date-asc" style={{ background: 'var(--surface)', color: 'var(--text)' }}>Oldest First</option>
                        </select>
                    </div>

                    {/* Select All Checkbox */}
                    <button
                        onClick={toggleSelectAll}
                        className="flex items-center gap-2 px-4 py-2.5 bg-slate-500/10 hover:bg-slate-500/20 border border-slate-500/10 rounded-xl transition-colors"
                    >
                        {selectedCandidates.length > 0 && selectedCandidates.length === allCandidates.filter(c => c.status === 'completed').length ? (
                            <CheckSquare className="w-4 h-4 text-blue-500" />
                        ) : (
                            <Square className="w-4 h-4 opacity-40" />
                        )}
                        <span className="text-[10px] font-bold uppercase tracking-widest">
                            {selectedCandidates.length > 0 ? `${selectedCandidates.length} Selected` : 'Select All'}
                        </span>
                    </button>
                </div>

                {/* Bulk Actions Bar (shows when candidates are selected) */}
                {selectedCandidates.length > 0 && (
                    <div className="flex items-center justify-between p-4 bg-blue-600/10 border border-blue-600/20 rounded-2xl animate-fadeIn">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold">
                                {selectedCandidates.length}
                            </div>
                            <span className="text-sm font-bold">candidates selected</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <button
                                onClick={handleBulkReject}
                                disabled={bulkActionLoading}
                                className="px-4 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2"
                            >
                                <XCircle className="w-4 h-4" />
                                Reject All
                            </button>
                            <button
                                onClick={handleBulkPromote}
                                disabled={bulkActionLoading}
                                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 shadow-lg shadow-emerald-600/30"
                            >
                                {bulkActionLoading ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    <CheckCircle2 className="w-4 h-4" />
                                )}
                                Promote All
                            </button>
                            <button
                                onClick={() => setSelectedCandidates([])}
                                className="p-2.5 hover:bg-slate-500/20 rounded-xl transition-colors"
                            >
                                <X className="w-4 h-4 opacity-50" />
                            </button>
                        </div>
                    </div>
                )}

                <div className="flex items-center justify-between px-2">
                    <h3 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-30">Active Evaluations</h3>
                    <span className="text-[10px] font-black opacity-20 italic hidden sm:inline">{allCandidates.length} Total Identified</span>
                </div>

                {allCandidates.map((cand) => {
                    const score = cand.compatibilityScore || 0;
                    const scoreColor = score >= 75 ? 'green' : score >= 50 ? 'yellow' : score >= 40 ? 'orange' : 'red';

                    return (
                        <div key={cand.localId} className="group">
                            {/* Collapsed Card - Clean Professional Layout */}
                            <div
                                className={`rounded-2xl border-2 transition-all cursor-pointer overflow-hidden ${expandedCandidateId === cand.localId
                                    ? 'bg-slate-500/10 border-blue-500/40 shadow-2xl'
                                    : 'bg-slate-500/[0.02] border-slate-500/10 hover:border-blue-500/30 hover:bg-slate-500/[0.05]'
                                    }`}
                                onClick={() => cand.status === 'completed' && setExpandedCandidateId(expandedCandidateId === cand.localId ? null : cand.localId)}
                            >
                                {/* Main Content */}
                                <div className="p-4 sm:p-5">
                                    {/* Row 1: Checkbox + Score + Name */}
                                    <div className="flex items-center gap-4 mb-3">
                                        {/* Selection Checkbox */}
                                        {cand.status === 'completed' && cand._id && (
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    toggleCandidateSelection(cand._id!);
                                                }}
                                                className={`flex-shrink-0 w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${selectedCandidates.includes(cand._id)
                                                    ? 'bg-blue-600 border-blue-600'
                                                    : 'border-slate-500/30 hover:border-blue-500/50'
                                                    }`}
                                            >
                                                {selectedCandidates.includes(cand._id) && (
                                                    <CheckCircle2 className="w-4 h-4 text-white" />
                                                )}
                                            </button>
                                        )}
                                        {/* Score Badge */}
                                        <div className={`w-14 h-14 sm:w-16 sm:h-16 rounded-xl flex-shrink-0 flex items-center justify-center ${cand.status === 'completed'
                                            ? scoreColor === 'green' ? 'bg-green-600/10 border-2 border-green-500/30'
                                                : scoreColor === 'yellow' ? 'bg-yellow-600/10 border-2 border-yellow-500/30'
                                                    : scoreColor === 'orange' ? 'bg-orange-600/10 border-2 border-orange-500/30'
                                                        : 'bg-red-600/10 border-2 border-red-500/30'
                                            : cand.status === 'error' ? 'bg-red-500/10 border-2 border-red-500/20'
                                                : cand.status === 'pending' ? 'bg-slate-500/10 border-2 border-slate-500/30'
                                                : 'bg-blue-500/10 border-2 border-blue-500/30'
                                            }`}>
                                            {cand.status === 'completed' ? (
                                                <span className={`text-xl sm:text-2xl font-black ${scoreColor === 'green' ? 'text-green-600'
                                                    : scoreColor === 'yellow' ? 'text-yellow-600'
                                                        : scoreColor === 'orange' ? 'text-orange-600'
                                                            : 'text-red-600'
                                                    }`}>{score}%</span>
                                            ) : cand.status === 'error' ? (
                                                <AlertCircle className="w-6 h-6 text-red-500" />
                                            ) : cand.status === 'pending' ? (
                                                <Clock className="w-6 h-6 text-slate-500" />
                                            ) : (
                                                <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                                            )}
                                        </div>

                                        {/* Name */}
                                        <div className="flex-1 min-w-0">
                                            <h4 className="font-black uppercase text-sm sm:text-base tracking-tight truncate" style={{ color: 'var(--text)' }}>
                                                {cand.name || ('file' in cand ? cand.file?.name : 'Processing...')}
                                            </h4>
                                        </div>

                                        {/* Expand Chevron */}
                                        {cand.status === 'completed' && (
                                            <div className={`p-2 rounded-lg transition-all flex-shrink-0 ${expandedCandidateId === cand.localId
                                                ? 'bg-blue-600/20 rotate-180'
                                                : 'bg-slate-500/10 group-hover:bg-blue-600/10'
                                                }`}>
                                                <ChevronDown className={`w-4 h-4 ${expandedCandidateId === cand.localId ? 'text-blue-600' : 'opacity-50'}`} />
                                            </div>
                                        )}
                                    </div>

                                    {/* Row 2: Status Badges */}
                                    <div className="flex flex-wrap items-center gap-2 mb-3">
                                        {/* Status Badge */}
                                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest ${cand.status === 'completed' ? 'bg-blue-600 text-white'
                                            : cand.status === 'error' ? 'bg-red-500 text-white'
                                                : 'bg-slate-500/20'
                                            }`}>
                                            <div className={`w-1.5 h-1.5 rounded-full ${cand.status === 'completed' ? 'bg-white animate-pulse' : 'bg-current'}`}></div>
                                            {cand.status}
                                        </span>

                                        {/* Score Category Badge */}
                                        {cand.status === 'completed' && (
                                            <span className={`px-2.5 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest ${scoreColor === 'green' ? 'bg-green-600/20 text-green-600'
                                                : scoreColor === 'yellow' ? 'bg-yellow-600/20 text-yellow-600'
                                                    : scoreColor === 'orange' ? 'bg-orange-600/20 text-orange-600'
                                                        : 'bg-red-600/20 text-red-600'
                                                }`}>
                                                {scoreColor === 'green' ? 'Excellent Match'
                                                    : scoreColor === 'yellow' ? 'Good Potential'
                                                        : scoreColor === 'orange' ? 'Moderate Fit'
                                                            : 'Low Match'}
                                            </span>
                                        )}

                                        {/* Error Message */}
                                        {'error' in cand && cand.error && (
                                            <span className="text-[8px] font-bold text-red-500 italic truncate">
                                                {cand.error}
                                            </span>
                                        )}
                                    </div>

                                    {/* Row 3: Action Buttons */}
                                    <div className="flex items-center gap-2 pt-3 border-t border-slate-500/10">
                                        {cand.status === 'pending' && (
                                            <>

                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handleDeleteLocal(cand.localId); }}
                                                    className="p-2.5 rounded-xl hover:bg-red-500/20 text-slate-500 hover:text-red-500 transition-all"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </>
                                        )}

                                        {cand.status === 'completed' && (cand.stage === 'SOURCING' || cand.stage === 'SCREENING' || !cand.stage) && (
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    if (cand._id) handleSelectOfficial(cand._id);
                                                }}
                                                disabled={actionLoading === cand._id}
                                                className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-[9px] font-black uppercase tracking-widest shadow-lg shadow-emerald-600/30 hover:bg-emerald-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                                            >
                                                {actionLoading === cand._id ? <Loader2 className="w-4 h-4 animate-spin" /> : '🚀'} Promote Entity
                                            </button>
                                        )}
                                        {cand.status === 'completed' && cand.stage === 'AI_INTERVIEW' && (
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    if (cand._id) router.push(`/candidates/${cand._id}/assessment`);
                                                }}
                                                className="flex-1 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-[9px] font-black uppercase tracking-widest shadow-lg shadow-blue-600/30 hover:bg-blue-700 transition-all flex items-center justify-center gap-2 cursor-pointer"
                                            >
                                                View Assessment
                                            </button>
                                        )}
                                        {cand.status === 'completed' && (
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    if (cand._id) handleRejectCandidate(cand as Candidate);
                                                }}
                                                disabled={actionLoading === cand._id}
                                                className="p-2.5 rounded-xl hover:bg-red-500/20 text-slate-500 hover:text-red-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                                                title="Remove Candidate"
                                            >
                                                {actionLoading === cand._id ? <Loader2 className="w-4 h-4 animate-spin text-red-500" /> : <Trash2 className="w-4 h-4" />}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>


                            {/* Expanded Detail */}
                            {expandedCandidateId === cand.localId && cand.status === 'completed' && (
                                <div className="mt-6 animate-fadeIn">
                                    {/* Show Interview Status for candidates in interview stages */}
                                    {(cand.stage === 'AI_INTERVIEW' || cand.stage === 'MANUAL_INTERVIEW') && (
                                        <div className="mb-6">
                                            <CandidateInterviewStatus
                                                candidate={cand as Candidate}
                                                onMoveToManual={cand.stage === 'AI_INTERVIEW' ? handleMoveToManual : undefined}
                                                isLoading={actionLoading === cand._id}
                                            />
                                        </div>
                                    )}

                                    <CandidateCard
                                        candidate={cand}
                                        onSelect={cand.stage !== 'AI_INTERVIEW' && cand.stage !== 'MANUAL_INTERVIEW' && cand.stage !== 'SELECTED' && cand.stage !== 'REJECTED' ? handleSelectCandidate : undefined}
                                        onReject={cand.stage !== 'AI_INTERVIEW' && cand.stage !== 'MANUAL_INTERVIEW' && cand.stage !== 'SELECTED' && cand.stage !== 'REJECTED' ? handleRejectCandidate : undefined}
                                        isExpanded={true}
                                        onToggleExpand={() => setExpandedCandidateId(null)}
                                        actionLoading={actionLoading === cand._id}
                                    />
                                </div>
                            )}
                        </div>
                    );
                })}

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
                {/* Action Bar (Moved below candidates) */}
                {(pendingCount > 0 || processingCount > 0) && (
                    <div className="flex gap-4 animate-fadeIn mt-4">
                        <button
                            onClick={handleEvaluateAll}
                            disabled={pendingCount === 0 || processingCount > 0}
                            className="flex-1 p-6 sm:p-8 rounded-[2rem] bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 bg-[length:200%_auto] hover:bg-right transition-all font-black uppercase text-[10px] sm:text-xs tracking-[0.3em] shadow-2xl shadow-blue-600/40 flex items-center justify-center gap-4 text-white hover:scale-[1.01] active:scale-[0.98]"
                        >
                            {processingCount > 0 ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" /> Analyzing...
                                </>
                            ) : (
                                <>
                                    <Brain className="w-5 h-5" /> Start AI Evaluation ({pendingCount})
                                </>
                            )}
                        </button>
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
