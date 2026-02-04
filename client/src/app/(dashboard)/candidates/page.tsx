'use client';

import { useEffect, useState, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { candidatesApi, jobsApi, assessmentApi } from '@/lib/api';
import { Candidate, Job } from '@/types';
import { Users, Briefcase, Star, Tag, MessageSquare, Phone, Clock, Search, Plus, X, CalendarPlus, CalendarDays, Archive, CheckSquare, Square, PlayCircle, Loader2, Trash2, Eye } from 'lucide-react';

const stageColors: Record<string, string> = {
    SOURCING: 'badge-info',
    SCREENING: 'badge-info',
    AI_INTERVIEW: 'badge-warning',
    MANUAL_INTERVIEW: 'badge-warning',
    SELECTED: 'badge-success',
    REJECTED: 'badge-danger',
};

const sourceColors: Record<string, string> = {
    email: 'bg-blue-500/10 text-blue-600',
    linkedin: 'bg-indigo-500/10 text-indigo-600',
    manual: 'bg-slate-500/10 text-slate-400',
    referral: 'bg-green-500/10 text-green-600',
    'job-board': 'bg-purple-500/10 text-purple-600',
};

interface ExtendedCandidate extends Omit<Candidate, 'job'> {
    // Fields that might be populated differently or extra
    job?: any;
    // Redundant but harmless to keep if they match, but better to remove if they are in base.
    // However, keeping them as optional overrides is fine if types match.
    // The main issue was 'job'.
}

function CandidatesContent() {
    const router = useRouter();
    const [candidates, setCandidates] = useState<ExtendedCandidate[]>([]);
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedJob, setSelectedJob] = useState('');
    const [stageFilter, setStageFilter] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [activeTab, setActiveTab] = useState<'all' | 'talent-pool'>('all');
    const [dateFilter, setDateFilter] = useState<'' | 'new' | 'recent' | 'old'>('');

    // Selection State
    const [selectedCandidates, setSelectedCandidates] = useState<Set<string>>(new Set());
    const [processingSelection, setProcessingSelection] = useState(false);

    // Upload modal state
    const [showUpload, setShowUpload] = useState(false);
    const [uploadData, setUploadData] = useState({ name: '', email: '', phone: '' });
    const [uploadFile, setUploadFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);

    // Tag modal
    const [showTagModal, setShowTagModal] = useState<string | null>(null);
    const [newTag, setNewTag] = useState('');

    // Note modal
    const [showNoteModal, setShowNoteModal] = useState<string | null>(null);
    const [newNote, setNewNote] = useState('');

    // Delete modal
    const [deleteModalCandidate, setDeleteModalCandidate] = useState<ExtendedCandidate | null>(null);
    const [deleting, setDeleting] = useState(false);

    const fetchCandidates = useCallback(async () => {
        try {
            setLoading(true);
            if (activeTab === 'talent-pool') {
                const res = await candidatesApi.getTalentPool({ search: searchQuery });
                let filtered = res.data.candidates;
                filtered = applyDateFilter(filtered);
                setCandidates(filtered);
            } else {
                const params: any = {};
                if (selectedJob) params.jobId = selectedJob;
                if (stageFilter) params.stage = stageFilter;
                const res = await candidatesApi.list(params);
                let filtered = res.data.candidates;
                if (searchQuery) {
                    filtered = filtered.filter((c: ExtendedCandidate) =>
                        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        c.email.toLowerCase().includes(searchQuery.toLowerCase())
                    );
                }
                filtered = applyDateFilter(filtered);
                setCandidates(filtered);
            }
        } catch (error) {
            console.error('Failed to fetch candidates:', error);
        } finally {
            setLoading(false);
        }
    }, [selectedJob, stageFilter, activeTab, searchQuery, dateFilter]);

    // Date filter helper
    const applyDateFilter = (candidatesList: ExtendedCandidate[]) => {
        if (!dateFilter) return candidatesList;

        const now = new Date();
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

        return candidatesList.filter((c: ExtendedCandidate) => {
            const createdAt = new Date(c.createdAt);
            if (dateFilter === 'new') {
                return createdAt >= sevenDaysAgo;
            } else if (dateFilter === 'recent') {
                return createdAt >= thirtyDaysAgo && createdAt < sevenDaysAgo;
            } else if (dateFilter === 'old') {
                return createdAt < thirtyDaysAgo;
            }
            return true;
        });
    };

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [_, jobsRes] = await Promise.all([
                    fetchCandidates(),
                    jobsApi.list(),
                ]);
                setJobs(jobsRes.data.jobs);
            } catch (error) {
                console.error('Failed to fetch data:', error);
            }
        };
        fetchData();
    }, [fetchCandidates]);

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!uploadFile || !selectedJob) return;

        setUploading(true);
        try {
            const formData = new FormData();
            formData.append('cv', uploadFile);
            formData.append('jobId', selectedJob);
            formData.append('name', uploadData.name);
            formData.append('email', uploadData.email);
            if (uploadData.phone) formData.append('phone', uploadData.phone);

            await candidatesApi.upload(formData);
            setShowUpload(false);
            setUploadData({ name: '', email: '', phone: '' });
            setUploadFile(null);
            fetchCandidates();
        } catch (error) {
            console.error('Upload failed:', error);
        } finally {
            setUploading(false);
        }
    };

    const handleAnalyze = async (candidateId: string) => {
        try {
            await candidatesApi.analyze(candidateId);
            fetchCandidates();
        } catch (error) {
            console.error('Analysis failed:', error);
        }
    };

    const handleAddToPool = async (candidateId: string) => {
        try {
            await candidatesApi.addToTalentPool(candidateId);
            fetchCandidates();
        } catch (error) {
            console.error('Failed to add to pool:', error);
        }
    };

    const handleRemoveFromPool = async (candidateId: string) => {
        try {
            await candidatesApi.removeFromTalentPool(candidateId);
            fetchCandidates();
        } catch (error) {
            console.error('Failed to remove from pool:', error);
        }
    };

    const handleAddTag = async (candidateId: string) => {
        if (!newTag.trim()) return;
        try {
            await candidatesApi.addTag(candidateId, newTag.trim());
            setNewTag('');
            setShowTagModal(null);
            fetchCandidates();
        } catch (error) {
            console.error('Failed to add tag:', error);
        }
    };

    const handleAddNote = async (candidateId: string) => {
        if (!newNote.trim()) return;
        try {
            await candidatesApi.addNote(candidateId, newNote.trim());
            setNewNote('');
            setShowNoteModal(null);
            fetchCandidates();
        } catch (error) {
            console.error('Failed to add note:', error);
        }
    };

    const handleLogOutreach = async (candidateId: string) => {
        try {
            await candidatesApi.logOutreach(candidateId, 'Contacted via system');
            fetchCandidates();
        } catch (error) {
            console.error('Failed to log outreach:', error);
        }
    };

    const getJobTitle = (job: any): string => {
        if (!job) return 'N/A';
        if (typeof job === 'object' && job.title) return job.title;
        return 'Unknown';
    };

    const toggleSelection = (id: string) => {
        const newSelected = new Set(selectedCandidates);
        if (newSelected.has(id)) {
            newSelected.delete(id);
        } else {
            newSelected.add(id);
        }
        setSelectedCandidates(newSelected);
    };

    const toggleSelectAll = () => {
        if (selectedCandidates.size === candidates.length) {
            setSelectedCandidates(new Set());
        } else {
            setSelectedCandidates(new Set(candidates.map(c => c._id)));
        }
    };

    const handleStartAssessment = async (candidateId?: string) => {
        const idsToProcess = candidateId ? [candidateId] : Array.from(selectedCandidates);
        if (idsToProcess.length === 0) return;

        setProcessingSelection(true);
        try {
            let successCount = 0;
            for (const id of idsToProcess) {
                try {
                    await assessmentApi.start(id);
                    successCount++;
                } catch (err) {
                    console.error(`Failed to start assessment for ${id}`, err);
                }
            }

            if (successCount > 0) {
                // Determine message based on count
                const message = successCount === 1
                    ? 'Candidate moved to Interview stage!'
                    : `${successCount} candidates moved to Interview stage!`;

                // Show simple alert for now or updated state
                // Ideally use a toast library but local state update is key
                alert(message);

                // Clear selection and refresh
                setSelectedCandidates(new Set());
                fetchCandidates();
            }
        } catch (error) {
            console.error('Batch processing error:', error);
        } finally {
            setProcessingSelection(false);
        }
    };

    // Accept Candidate - Move to SCREENING and redirect to assessment page
    const handleAccept = async (candidateId: string) => {
        try {
            const response = await candidatesApi.updateStage(candidateId, 'SCREENING');
            console.log('Accept response:', response.data);
            // Redirect to candidate detail page where admin can start assessment
            router.push(`/candidates/${candidateId}`);
        } catch (error: any) {
            console.error('Failed to accept candidate:', error);
            const errorMessage = error.response?.data?.error || error.response?.data?.errors?.[0]?.msg || error.message || 'Unknown error';
            alert(`Failed to accept candidate: ${errorMessage}`);
        }
    };

    // Reject Candidate
    const handleReject = async (candidateId: string) => {
        if (!confirm('Are you sure you want to reject this candidate?')) return;
        try {
            await candidatesApi.updateStage(candidateId, 'REJECTED');
            fetchCandidates();
        } catch (error) {
            console.error('Failed to reject candidate:', error);
        }
    };

    // Delete Candidate
    const handleDeleteCandidate = async () => {
        if (!deleteModalCandidate) return;
        setDeleting(true);
        try {
            await candidatesApi.delete(deleteModalCandidate._id);
            setCandidates(candidates.filter(c => c._id !== deleteModalCandidate._id));
            setDeleteModalCandidate(null);
        } catch (error) {
            console.error('Failed to delete candidate:', error);
        } finally {
            setDeleting(false);
        }
    };

    const stages = ['', 'SOURCING', 'SCREENING', 'AI_INTERVIEW', 'MANUAL_INTERVIEW', 'SELECTED', 'REJECTED'];


    return (
        <div className="animate-fadeIn">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-6 mb-8">
                <div>
                    <h1 className="text-4xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>Candidate Pipeline</h1>
                    <p className="opacity-60 mt-1 font-medium italic">Upload CVs & Manage Your Assessment Pipeline</p>
                </div>
                <button onClick={() => setShowUpload(true)} className="p-3 px-6 rounded-xl bg-blue-600 text-white shadow-xl shadow-blue-600/20 flex items-center gap-2 font-black uppercase text-[10px] tracking-widest hover:scale-[1.02] transition-transform">
                    <Plus className="w-4 h-4" /> Upload CV
                </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mb-6 p-1 bg-slate-500/5 rounded-xl w-fit flex-wrap">
                <button
                    onClick={() => { setActiveTab('all'); setStageFilter(''); }}
                    className={`px-6 py-3 rounded-lg font-black text-[10px] uppercase tracking-widest transition-all flex items-center gap-2 ${activeTab === 'all' && !stageFilter
                        ? 'bg-blue-600 text-white shadow-lg'
                        : 'hover:bg-slate-500/5'
                        }`}
                >
                    <Users className="w-4 h-4" /> All ({candidates.length})
                </button>
                <button
                    onClick={() => { setActiveTab('all'); setStageFilter('SCREENING'); }}
                    className={`px-6 py-3 rounded-lg font-black text-[10px] uppercase tracking-widest transition-all flex items-center gap-2 ${stageFilter === 'SCREENING'
                        ? 'bg-indigo-600 text-white shadow-lg'
                        : 'hover:bg-slate-500/5'
                        }`}
                >
                    <Clock className="w-4 h-4" /> In Pipeline
                </button>
                <button
                    onClick={() => { setActiveTab('all'); setStageFilter('REJECTED'); }}
                    className={`px-6 py-3 rounded-lg font-black text-[10px] uppercase tracking-widest transition-all flex items-center gap-2 ${stageFilter === 'REJECTED'
                        ? 'bg-red-600 text-white shadow-lg'
                        : 'hover:bg-slate-500/5 text-red-500/70'
                        }`}
                >
                    <X className="w-4 h-4" /> Failed/Rejected
                </button>
                <button
                    onClick={() => { setActiveTab('all'); setStageFilter('SELECTED'); }}
                    className={`px-6 py-3 rounded-lg font-black text-[10px] uppercase tracking-widest transition-all flex items-center gap-2 ${stageFilter === 'SELECTED'
                        ? 'bg-green-600 text-white shadow-lg'
                        : 'hover:bg-slate-500/5 text-green-500/70'
                        }`}
                >
                    <CheckSquare className="w-4 h-4" /> Hired
                </button>
                <div className="w-px h-8 bg-slate-500/20 my-auto mx-2"></div>
                <button
                    onClick={() => { setActiveTab('talent-pool'); setStageFilter(''); }}
                    className={`px-6 py-3 rounded-lg font-black text-[10px] uppercase tracking-widest transition-all flex items-center gap-2 ${activeTab === 'talent-pool'
                        ? 'bg-amber-600 text-white shadow-lg'
                        : 'hover:bg-slate-500/5 text-amber-500/70'
                        }`}
                >
                    <Star className="w-4 h-4" /> Talent Pool
                </button>
            </div>

            {/* Search & Filters */}
            <div className="flex gap-4 mb-8 flex-wrap">
                <div className="relative flex-1 min-w-[250px] max-w-md">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 opacity-40" />
                    <input
                        type="text"
                        placeholder="Search by name, email..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="input pl-12 py-3 w-full"
                    />
                </div>

                {activeTab === 'all' && (
                    <div className="flex gap-4 p-2 rounded-2xl bg-slate-500/5">
                        <select
                            value={selectedJob}
                            onChange={(e) => setSelectedJob(e.target.value)}
                            className="input py-2 pl-4 pr-10 font-black text-[10px] uppercase tracking-widest border-none bg-transparent hover:bg-slate-500/5 transition-all cursor-pointer appearance-none min-w-[200px]"
                        >
                            <option value="">All Jobs</option>
                            {jobs.map((job) => (
                                <option key={job._id} value={job._id}>{job.title}</option>
                            ))}
                        </select>

                        <div className="w-px h-6 bg-slate-500/10 my-auto hidden sm:block"></div>

                        <select
                            value={stageFilter}
                            onChange={(e) => setStageFilter(e.target.value)}
                            className="input py-2 pl-4 pr-10 font-black text-[10px] uppercase tracking-widest border-none bg-transparent hover:bg-slate-500/5 transition-all cursor-pointer appearance-none min-w-[150px]"
                        >
                            <option value="">All Stages</option>
                            {stages.filter(s => s).map((stage) => (
                                <option key={stage} value={stage}>{stage.replace('_', ' ')}</option>
                            ))}
                        </select>

                        <div className="w-px h-6 bg-slate-500/10 my-auto hidden sm:block"></div>

                        <select
                            value={dateFilter}
                            onChange={(e) => setDateFilter(e.target.value as '' | 'new' | 'recent' | 'old')}
                            className="input py-2 pl-4 pr-10 font-black text-[10px] uppercase tracking-widest border-none bg-transparent hover:bg-slate-500/5 transition-all cursor-pointer appearance-none min-w-[150px]"
                        >
                            <option value="">All Time</option>
                            <option value="new">★ New (7 days)</option>
                            <option value="recent">◆ Recent (30 days)</option>
                            <option value="old">○ Older</option>
                        </select>
                    </div>
                )}

                {/* Bulk Actions Bar */}
                {selectedCandidates.size > 0 && (
                    <div className="flex-1 flex items-center gap-4 animate-fadeIn p-2 px-4 rounded-xl bg-blue-600/10 border border-blue-600/20">
                        <span className="text-[10px] font-black uppercase tracking-widest text-blue-600">
                            {selectedCandidates.size} Selected
                        </span>
                        <div className="h-4 w-px bg-blue-600/20"></div>
                        <button
                            onClick={() => handleStartAssessment()}
                            disabled={processingSelection}
                            className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-blue-600 hover:text-blue-700 disabled:opacity-50"
                        >
                            {processingSelection ? <Loader2 className="w-3 h-3 animate-spin" /> : <PlayCircle className="w-3 h-3" />}
                            Start Interview ({selectedCandidates.size})
                        </button>
                    </div>
                )}
            </div>

            {/* Select All Checkbox (Only if candidates exist) */}
            {candidates.length > 0 && (
                <div className="mb-4 flex items-center gap-3 px-1 text-slate-400">
                    <button
                        onClick={toggleSelectAll}
                        className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest hover:text-blue-600 transition-colors"
                    >
                        {selectedCandidates.size === candidates.length ? (
                            <CheckSquare className="w-4 h-4 text-blue-600" />
                        ) : (
                            <Square className="w-4 h-4" />
                        )}
                        Select All
                    </button>
                </div>
            )}

            {/* Candidates Grid */}
            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
                </div>
            ) : candidates.length === 0 ? (
                <div className="card text-center py-24 border-2 border-dashed border-slate-500/10">
                    <span className="text-6xl mb-6 block grayscale opacity-30">👥</span>
                    <h3 className="text-xl font-black uppercase tracking-tight" style={{ color: 'var(--text)' }}>
                        {activeTab === 'talent-pool' ? 'Talent Pool Empty' : 'No Candidates Found'}
                    </h3>
                    <p className="opacity-40 text-sm font-bold mt-2 uppercase tracking-widest max-w-sm mx-auto p-4 italic">
                        {activeTab === 'talent-pool'
                            ? 'Add candidates to your talent pool for future opportunities.'
                            : 'Start by uploading CVs or wait for email applications.'}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {candidates.map((candidate) => (
                        <div key={candidate._id} className={`card shadow-xl border-none p-0 overflow-hidden hover:shadow-2xl transition-all group bg-slate-500/[0.02] relative ${candidate.stage === 'REJECTED' ? 'ring-2 ring-red-500/30' :
                            candidate.stage === 'SELECTED' ? 'ring-2 ring-green-500/30' : ''
                            }`}>
                            {/* Rejected Status Bar */}
                            {candidate.stage === 'REJECTED' && (
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-600 to-rose-500"></div>
                            )}
                            {candidate.stage === 'SELECTED' && (
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-green-600 to-emerald-500"></div>
                            )}
                            {/* Card Header */}
                            <div className="p-6 pb-4 border-b border-slate-500/5 relative">
                                {/* Checkbox */}
                                <button
                                    onClick={(e) => {
                                        e.preventDefault();
                                        toggleSelection(candidate._id);
                                    }}
                                    className="absolute top-6 right-6 p-1 text-slate-400 hover:text-blue-600 transition-colors z-20"
                                >
                                    {selectedCandidates.has(candidate._id) ? (
                                        <CheckSquare className="w-5 h-5 text-blue-600" />
                                    ) : (
                                        <Square className="w-5 h-5 opacity-40 hover:opacity-100" />
                                    )}
                                </button>

                                <div className="flex items-start justify-between mb-3 pr-8">
                                    <Link href={`/candidates/${candidate._id}`} className="block flex-1 group-card-hover">
                                        <h3 className="font-black text-lg uppercase tracking-tight group-hover:text-blue-600 transition-colors" style={{ color: 'var(--text)' }}>
                                            {candidate.name}
                                        </h3>
                                        {candidate.currentTitle && (
                                            <p className="text-xs font-bold opacity-50 mt-1">{candidate.currentTitle}</p>
                                        )}
                                    </Link>

                                </div>

                                <p className="text-[10px] font-black opacity-30 uppercase tracking-tight">{candidate.email}</p>

                                {/* Job Applied For */}
                                <div className="flex items-center gap-2 mt-3">
                                    <Briefcase className="w-3 h-3 opacity-40" />
                                    <span className="text-[10px] font-black uppercase tracking-widest opacity-60">
                                        {getJobTitle(candidate.job)}
                                    </span>
                                </div>
                            </div>

                            {/* Stats */}
                            <div className="grid grid-cols-3 divide-x divide-slate-500/5 bg-slate-500/[0.03]">
                                <div className="p-4 text-center">
                                    <p className="text-[9px] font-black uppercase tracking-widest opacity-40 mb-1">Match</p>
                                    {candidate.compatibilityScore !== undefined ? (
                                        <p className={`text-xl font-black ${candidate.compatibilityScore >= 70 ? 'text-green-500' : 'text-yellow-500'}`}>
                                            {candidate.compatibilityScore}%
                                        </p>
                                    ) : (
                                        <p className="text-xs font-black opacity-20">—</p>
                                    )}
                                </div>
                                <div className="p-4 text-center">
                                    <p className="text-[9px] font-black uppercase tracking-widest opacity-40 mb-1">Stage</p>
                                    <span className={`text-[8px] font-black px-2 py-1 rounded uppercase ${stageColors[candidate.stage]}`}>
                                        {candidate.stage.replace('_', ' ')}
                                    </span>
                                </div>
                                <div className="p-4 text-center">
                                    <p className="text-[9px] font-black uppercase tracking-widest opacity-40 mb-1">Source</p>
                                    <span className={`text-[8px] font-black px-2 py-1 rounded uppercase ${sourceColors[candidate.source] || 'bg-slate-500/10'}`}>
                                        {candidate.source}
                                    </span>
                                </div>
                            </div>

                            {/* Tags */}
                            <div className="p-4 border-t border-slate-500/5">
                                <div className="flex flex-wrap gap-2 items-center">
                                    {candidate.tags?.slice(0, 3).map((tag, i) => (
                                        <span key={i} className="text-[9px] font-black uppercase tracking-wider px-2 py-1 rounded-lg bg-blue-600/10 text-blue-600">
                                            {tag}
                                        </span>
                                    ))}
                                    {(candidate.tags?.length || 0) > 3 && (
                                        <span className="text-[9px] font-black opacity-40">+{candidate.tags!.length - 3}</span>
                                    )}
                                    <button
                                        onClick={() => setShowTagModal(candidate._id)}
                                        className="p-1.5 rounded-lg bg-slate-500/5 hover:bg-blue-600/10 hover:text-blue-600 transition-all"
                                        title="Add Tag"
                                    >
                                        <Tag className="w-3 h-3" />
                                    </button>
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="p-4 pt-2 flex gap-2 border-t border-slate-500/5">
                                <button
                                    onClick={() => handleStartAssessment(candidate._id)}
                                    disabled={processingSelection}
                                    className="p-2.5 rounded-xl bg-blue-600/10 text-blue-600 hover:bg-blue-600 hover:text-white transition-all disabled:opacity-50"
                                    title="Start Interview"
                                >
                                    {processingSelection ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlayCircle className="w-4 h-4" />}
                                </button>
                                <Link
                                    href={`/candidates/${candidate._id}`}
                                    className="flex-1 p-2.5 rounded-xl bg-slate-500/5 text-[9px] font-black uppercase tracking-widest text-center hover:bg-slate-500/10 transition-all flex items-center justify-center"
                                >
                                    View Profile
                                </Link>
                                <button
                                    onClick={() => setShowNoteModal(candidate._id)}
                                    className="p-2.5 rounded-xl bg-slate-500/5 hover:bg-indigo-600/10 hover:text-indigo-600 transition-all"
                                    title="Add Note"
                                >
                                    <MessageSquare className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => setDeleteModalCandidate(candidate)}
                                    className="p-2.5 rounded-xl bg-red-600/10 text-red-600 hover:bg-red-600 hover:text-white transition-all"
                                    title="Delete Candidate"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                                {!candidate.compatibilityScore && (
                                    <button
                                        onClick={() => handleAnalyze(candidate._id)}
                                        className="p-2.5 rounded-xl bg-slate-500/5 hover:bg-purple-600/10 hover:text-purple-600 transition-all"
                                        title="Run AI Analysis"
                                    >
                                        🔍
                                    </button>
                                )}
                            </div>

                            {/* AI Insights & Recommendation */}
                            {candidate.aiAnalysis?.recommendation && (
                                <div className="px-4 pb-2">
                                    <div className={`p-3 rounded-xl text-[10px] font-black uppercase tracking-widest text-center ${candidate.aiAnalysis.recommendation === 'EXCELLENT' ? 'bg-green-500/10 text-green-600' :
                                        candidate.aiAnalysis.recommendation === 'GOOD' ? 'bg-blue-500/10 text-blue-600' :
                                            candidate.aiAnalysis.recommendation === 'FAIR' ? 'bg-yellow-500/10 text-yellow-600' :
                                                'bg-red-500/10 text-red-600'
                                        }`}>
                                        🤖 AI: {candidate.aiAnalysis.recommendation} MATCH
                                    </div>
                                </div>
                            )}

                            {/* Accept/Reject Actions - Only for SOURCING stage */}
                            {candidate.stage === 'SOURCING' && (
                                <div className="p-4 pt-2 flex gap-2 border-t border-slate-500/5">
                                    <button
                                        onClick={() => handleAccept(candidate._id)}
                                        className="flex-1 p-3 rounded-xl bg-green-600/10 text-green-600 hover:bg-green-600 hover:text-white transition-all text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2"
                                    >
                                        ✓ Accept
                                    </button>
                                    <button
                                        onClick={() => handleReject(candidate._id)}
                                        className="flex-1 p-3 rounded-xl bg-red-600/10 text-red-600 hover:bg-red-600 hover:text-white transition-all text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2"
                                    >
                                        ✗ Reject
                                    </button>
                                </div>
                            )}

                            {/* Last Contacted */}
                            {candidate.lastContactedAt && (
                                <div className="px-4 pb-4">
                                    <div className="flex items-center gap-2 text-[9px] font-black opacity-40 uppercase tracking-widest">
                                        <Clock className="w-3 h-3" />
                                        Last contacted: {new Date(candidate.lastContactedAt).toLocaleDateString()}
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Upload Modal */}
            {showUpload && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
                    <div className="bg-slate-800 border-none rounded-3xl p-10 w-full max-w-md shadow-2xl relative overflow-hidden"
                        style={{ background: 'var(--surface)', border: '1px solid var(--surface-border)' }}>
                        <div className="absolute top-0 left-0 w-full h-1.5 bg-blue-600 drop-shadow-[0_0_10px_rgba(59,130,246,0.5)]"></div>
                        <button onClick={() => setShowUpload(false)} className="absolute top-4 right-4 p-2 hover:bg-slate-500/10 rounded-lg transition-all">
                            <X className="w-5 h-5 opacity-60" />
                        </button>

                        <h2 className="text-3xl font-black mb-2 uppercase tracking-tight" style={{ color: 'var(--text)' }}>Ingest Document</h2>
                        <p className="opacity-40 text-[10px] font-black uppercase tracking-widest mb-10 italic">Upload candidate CV for AI processing</p>

                        <form onSubmit={handleUpload} className="space-y-6">
                            <div className="space-y-2">
                                <label className="input-label ml-1">Target Job *</label>
                                <select
                                    value={selectedJob}
                                    onChange={(e) => setSelectedJob(e.target.value)}
                                    className="input font-bold py-4 border-none shadow-inner cursor-pointer"
                                    required
                                >
                                    <option value="">Select Job</option>
                                    {jobs.map((job) => (
                                        <option key={job._id} value={job._id}>{job.title}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="input-label ml-1 opacity-40">Full Name (Optional)</label>
                                    <input
                                        type="text"
                                        value={uploadData.name}
                                        onChange={(e) => setUploadData({ ...uploadData, name: e.target.value })}
                                        className="input font-bold py-4 border-none shadow-inner"
                                        placeholder="AI will extract"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="input-label ml-1 opacity-40">Email (Optional)</label>
                                    <input
                                        type="email"
                                        value={uploadData.email}
                                        onChange={(e) => setUploadData({ ...uploadData, email: e.target.value })}
                                        className="input font-bold py-4 border-none shadow-inner"
                                        placeholder="AI will extract"
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label className="input-label ml-1">Upload CV Record *</label>
                                <input
                                    type="file"
                                    accept=".pdf,.docx,.txt"
                                    onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                                    className="input font-bold py-4 border-none shadow-inner pt-[13px] text-xs opacity-60 cursor-pointer"
                                    required
                                />
                                <p className="text-[8px] font-black opacity-30 uppercase tracking-[0.2em] mt-2">PDF, DOCX, or TXT supported</p>
                            </div>
                            <div className="flex gap-4 pt-6">
                                <button type="button" onClick={() => setShowUpload(false)} className="btn btn-secondary flex-1 py-4 font-black uppercase text-[10px] tracking-widest">
                                    Cancel
                                </button>
                                <button type="submit" disabled={uploading} className="btn btn-primary flex-1 py-4 font-black uppercase text-[10px] tracking-widest shadow-xl shadow-blue-600/20">
                                    {uploading ? 'Processing...' : 'Upload'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Tag Modal */}
            {showTagModal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
                    <div className="bg-slate-800 border-none rounded-2xl p-8 w-full max-w-sm shadow-2xl"
                        style={{ background: 'var(--surface)', border: '1px solid var(--surface-border)' }}>
                        <h3 className="text-xl font-black mb-6 uppercase tracking-tight" style={{ color: 'var(--text)' }}>Add Tag</h3>
                        <input
                            type="text"
                            value={newTag}
                            onChange={(e) => setNewTag(e.target.value)}
                            placeholder="e.g. Senior, Remote, React Expert"
                            className="input w-full mb-6"
                            onKeyDown={(e) => e.key === 'Enter' && handleAddTag(showTagModal)}
                        />
                        <div className="flex gap-4">
                            <button onClick={() => setShowTagModal(null)} className="btn btn-secondary flex-1">Cancel</button>
                            <button onClick={() => handleAddTag(showTagModal)} className="btn btn-primary flex-1">Add Tag</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Note Modal */}
            {showNoteModal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
                    <div className="bg-slate-800 border-none rounded-2xl p-8 w-full max-w-md shadow-2xl"
                        style={{ background: 'var(--surface)', border: '1px solid var(--surface-border)' }}>
                        <h3 className="text-xl font-black mb-6 uppercase tracking-tight" style={{ color: 'var(--text)' }}>Add Note</h3>
                        <textarea
                            value={newNote}
                            onChange={(e) => setNewNote(e.target.value)}
                            placeholder="Add your notes about this candidate..."
                            className="input w-full mb-6 min-h-[120px] resize-none"
                            rows={4}
                        />
                        <div className="flex gap-4">
                            <button onClick={() => setShowNoteModal(null)} className="btn btn-secondary flex-1">Cancel</button>
                            <button onClick={() => handleAddNote(showNoteModal)} className="btn btn-primary flex-1">Save Note</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {deleteModalCandidate && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="rounded-2xl shadow-2xl max-w-md w-full p-8" style={{ background: 'var(--surface)' }}>
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-lg font-black uppercase tracking-tight text-red-600 flex items-center gap-2">
                                <Trash2 className="w-5 h-5" />
                                Delete Candidate
                            </h3>
                            <button
                                onClick={() => setDeleteModalCandidate(null)}
                                className="p-2 rounded-lg hover:bg-slate-500/10 transition-all"
                            >
                                <X className="w-5 h-5 opacity-60" />
                            </button>
                        </div>

                        <p className="text-sm font-medium opacity-70 mb-4">
                            Are you sure you want to delete this candidate?
                        </p>
                        <div className="p-4 rounded-xl bg-red-600/5 border border-red-600/10 mb-6">
                            <p className="font-black text-lg">{deleteModalCandidate.name}</p>
                            <p className="text-sm opacity-60">{deleteModalCandidate.email}</p>
                        </div>
                        <p className="text-xs font-bold text-red-600 mb-6">
                            ⚠️ This action cannot be undone. All candidate data will be permanently removed.
                        </p>

                        <div className="flex gap-3">
                            <button
                                onClick={() => setDeleteModalCandidate(null)}
                                disabled={deleting}
                                className="flex-1 px-4 py-3 rounded-xl border border-slate-500/20 text-[10px] font-black uppercase tracking-widest hover:bg-slate-500/10 transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleDeleteCandidate}
                                disabled={deleting}
                                className="flex-1 px-4 py-3 rounded-xl bg-red-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-red-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {deleting ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    <>
                                        <Trash2 className="w-4 h-4" />
                                        Delete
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

export default function CandidatesPage() {
    return (
        <Suspense fallback={<div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div></div>}>
            <CandidatesContent />
        </Suspense>
    );
}
