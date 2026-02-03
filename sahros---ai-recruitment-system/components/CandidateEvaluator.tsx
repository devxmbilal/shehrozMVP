import React, { useRef, useMemo, useState } from 'react';
import { evaluateCandidate } from '../services/geminiService';
import type { Candidate, JobRecord, AppAction } from '../types';
import { UploadIcon } from './icons/UploadIcon';
import { SpinnerIcon } from './icons/SpinnerIcon';
import { DocumentIcon } from './icons/DocumentIcon';
import { parseFile } from '../utils/fileParser';
import { ComparisonChart } from './ComparisonChart';
import { CandidateDetail } from './CandidateDetail';
import { ChevronDownIcon } from './icons/ChevronDownIcon';
import { TrashIcon } from './icons/TrashIcon';
import { BotIcon } from './icons/BotIcon';
import { LinkedinIcon } from './icons/LinkedinIcon';
import { MailIcon } from './icons/MailIcon';
import { SendInviteModal } from './SendInviteModal';

interface CandidateEvaluatorProps {
  activeJob: JobRecord | null;
  candidates: Candidate[];
  setError: (error: string | null) => void;
  onStartAutomatedInterview: () => void;
  dispatch: React.Dispatch<AppAction>;
}

type ImportSource = 'linkedin' | 'email';

export const CandidateEvaluator: React.FC<CandidateEvaluatorProps> = ({
  activeJob,
  candidates,
  setError,
  onStartAutomatedInterview,
  dispatch,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [expandedCandidateId, setExpandedCandidateId] = useState<string | null>(null);
  const [selectedCandidateIds, setSelectedCandidateIds] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [importSource, setImportSource] = useState<ImportSource>('linkedin');
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  
  const jobDescription = activeJob?.jobDescription || '';

  const handleFileDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    if (jobDescription) {
      handleFiles(event.dataTransfer.files);
    }
  };

  const handleDragEvents = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.type === 'dragenter' || event.type === 'dragover') {
      if (jobDescription) setIsDragging(true);
    } else if (event.type === 'dragleave') {
      setIsDragging(false);
    }
  };

  const handleFileUploadChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    handleFiles(event.target.files);
  };
  
  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0 || !activeJob) return;

    setError(null);
    
    const filesArray: File[] = Array.from(files);
    const newCandidates: Candidate[] = filesArray.map(file => ({
      id: crypto.randomUUID(),
      fileName: file.name,
      cvText: '',
      result: null,
      status: 'parsing',
      stage: 'screening',
    }));

    dispatch({ type: 'ADD_CANDIDATES', payload: { jobId: activeJob.id, candidates: newCandidates } });

    filesArray.forEach(async (file, index) => {
      const candidateId = newCandidates[index].id;
      try {
        const text = await parseFile(file);
        dispatch({ type: 'UPDATE_CANDIDATE', payload: { jobId: activeJob.id, candidateId, updates: { cvText: text, status: 'pending' } } });
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred during file parsing.';
        dispatch({ type: 'UPDATE_CANDIDATE', payload: { jobId: activeJob.id, candidateId, updates: { status: 'error', error: errorMessage } } });
      }
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleEvaluateAll = async () => {
    if (!activeJob) return;
    setError(null);

    const pendingCandidates = candidates.filter(c => c.status === 'pending');
    if (pendingCandidates.length === 0) return;

    pendingCandidates.forEach(c => {
        dispatch({ type: 'UPDATE_CANDIDATE', payload: { jobId: activeJob.id, candidateId: c.id, updates: { status: 'evaluating' } } });
    });

    for (const candidate of pendingCandidates) {
      try {
        const result = await evaluateCandidate(jobDescription, candidate.cvText);
        dispatch({ type: 'UPDATE_CANDIDATE', payload: { 
          jobId: activeJob.id, 
          candidateId: candidate.id, 
          updates: {
            name: result.name,
            email: result.email || undefined,
            result,
            status: 'completed',
            evaluatedAt: new Date(),
          } 
        } });
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown evaluation error occurred.';
        dispatch({ type: 'UPDATE_CANDIDATE', payload: { jobId: activeJob.id, candidateId: candidate.id, updates: { status: 'error', error: errorMessage } } });
      }
    }
  };

  const handleStartAIInterviewClick = () => {
    if (!activeJob) return;
    if (selectedCandidateIds.length > 0) {
        setIsInviteModalOpen(true);
    }
  };

  const handleSendInvites = (candidatesWithEmails: Array<{ id: string, email: string }>) => {
    if (!activeJob) return;
    
    const candidateIdsToMove = candidatesWithEmails.map(c => c.id);

    candidatesWithEmails.forEach(c => {
      dispatch({ type: 'UPDATE_CANDIDATE', payload: { jobId: activeJob.id, candidateId: c.id, updates: { email: c.email } } });
    });

    dispatch({ type: 'UPDATE_CANDIDATES_STAGE', payload: { jobId: activeJob.id, candidateIds: candidateIdsToMove, stage: 'automated_interview' } });

    setIsInviteModalOpen(false);
    onStartAutomatedInterview();
    setSelectedCandidateIds(prev => prev.filter(id => !candidateIdsToMove.includes(id)));
  };


  const handleDeleteCandidate = (candidateId: string) => {
    if (!activeJob) return;
    dispatch({ type: 'DELETE_CANDIDATE', payload: { jobId: activeJob.id, candidateId } });
    setSelectedCandidateIds(prev => prev.filter(id => id !== candidateId));
    if (expandedCandidateId === candidateId) {
        setExpandedCandidateId(null);
    }
  };

  const handleToggleExpand = (candidateId: string) => {
    setExpandedCandidateId(prevId => (prevId === candidateId ? null : candidateId));
  };
  
  const handleToggleSelect = (candidateId: string) => {
    setSelectedCandidateIds(prev =>
      prev.includes(candidateId)
        ? prev.filter(id => id !== candidateId)
        : [...prev, candidateId]
    );
  };

  const isEvaluating = useMemo(() => candidates.some(c => c.status === 'evaluating'), [candidates]);
  const hasPending = useMemo(() => candidates.some(c => c.status === 'pending'), [candidates]);
  const hasCompleted = useMemo(() => candidates.some(c => c.status === 'completed'), [candidates]);
  const isParsing = useMemo(() => candidates.some(c => c.status === 'parsing'), [candidates]);
  
  const candidatesForModal = useMemo(() => {
    return candidates.filter(c => selectedCandidateIds.includes(c.id));
  }, [candidates, selectedCandidateIds]);


  return (
    <div className="bg-white dark:bg-slate-800/50 p-6 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 h-full flex flex-col">
      <h2 className="text-2xl font-bold mb-4 text-slate-800 dark:text-slate-100">2. Candidate Evaluation</h2>
      
      <p className={`text-sm mb-4 ${jobDescription ? 'text-green-600 dark:text-green-400' : 'text-slate-500 dark:text-slate-400'}`}>
        {jobDescription ? `Evaluating candidates for: ${activeJob?.jobId ? `${activeJob.jobId} - ` : ''}${activeJob?.roleTitle}` : 'Create or select a job to begin.'}
      </p>

      <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
        <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-3">Import Candidates</h3>
        <div className="flex p-1 bg-slate-200 dark:bg-slate-800 rounded-lg mb-4">
            <button
                onClick={() => setImportSource('linkedin')}
                className={`w-full flex items-center justify-center gap-2 font-semibold py-2 px-3 rounded-md transition-all text-sm ${importSource === 'linkedin' ? 'bg-white dark:bg-slate-700 shadow text-blue-600 dark:text-sky-300' : 'text-slate-600 dark:text-slate-300 hover:bg-white/50 dark:hover:bg-slate-700/50'}`}
            >
                <LinkedinIcon className="w-5 h-5" /> From LinkedIn
            </button>
            <button
                onClick={() => setImportSource('email')}
                className={`w-full flex items-center justify-center gap-2 font-semibold py-2 px-3 rounded-md transition-all text-sm ${importSource === 'email' ? 'bg-white dark:bg-slate-700 shadow text-blue-600 dark:text-sky-300' : 'text-slate-600 dark:text-slate-300 hover:bg-white/50 dark:hover:bg-slate-700/50'}`}
            >
                <MailIcon className="w-5 h-5" /> From Email
            </button>
        </div>
        
        <div className="text-sm text-slate-600 dark:text-slate-400 space-y-2 mb-4 px-1">
            {importSource === 'linkedin' && (
                <ol className="list-decimal list-inside space-y-1">
                    <li>In LinkedIn Recruiter, export your talent pool to PDF.</li>
                    <li>Drag & drop the downloaded files into the zone below.</li>
                </ol>
            )}
             {importSource === 'email' && (
                <ol className="list-decimal list-inside space-y-1">
                    <li>Download all CV attachments from candidate emails.</li>
                    <li>Drag & drop all files into the zone below.</li>
                </ol>
            )}
        </div>

        <div
          onDrop={handleFileDrop}
          onDragOver={handleDragEvents}
          onDragEnter={handleDragEvents}
          onDragLeave={handleDragEvents}
          className={`flex items-center justify-center w-full p-4 border-2 border-dashed rounded-lg transition-colors ${!jobDescription ? 'bg-slate-100 dark:bg-slate-800 cursor-not-allowed' : isDragging ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30' : 'border-slate-300 dark:border-slate-600 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800'}`}
          onClick={() => jobDescription && fileInputRef.current?.click()}
        >
          <div className="text-center">
            {isParsing ? <SpinnerIcon className="mx-auto h-8 w-8 text-slate-400" /> : <UploadIcon className="mx-auto h-8 w-8 text-slate-400" />}
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              {isDragging ? 'Drop files here' : (isParsing ? 'Parsing documents...' : candidates.length > 0 ? `${candidates.length} CV(s) loaded. Add more?` : 'Drag, drop, or click to upload')}
            </p>
          </div>
        </div>
        <input type="file" ref={fileInputRef} onChange={handleFileUploadChange} accept=".txt,.md,.pdf,.docx" className="hidden" multiple disabled={!jobDescription} />
      </div>
      
      <div className="mt-4 space-y-2">
        <button onClick={handleEvaluateAll} disabled={!jobDescription || isEvaluating || !hasPending || isParsing} className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors">
          {isEvaluating ? <SpinnerIcon /> : <DocumentIcon />}
          {isEvaluating ? `Evaluating...` : `Evaluate ${candidates.filter(c => c.status === 'pending').length} Candidate(s)`}
        </button>
        {hasCompleted && (
          <button
            onClick={handleStartAIInterviewClick}
            disabled={selectedCandidateIds.length === 0}
            className="w-full flex items-center justify-center gap-2 bg-slate-700 text-white font-semibold py-2 px-4 rounded-lg hover:bg-slate-800 disabled:bg-slate-400 disabled:cursor-not-allowed transition-colors"
          >
            <BotIcon className="w-5 h-5" />
            Start AI Interview ({selectedCandidateIds.length})
          </button>
        )}
      </div>

      <div className="mt-6 flex-grow space-y-4 overflow-y-auto">
        {hasCompleted && <ComparisonChart candidates={candidates} />}
        
        <div className="space-y-2">
            {candidates.map(candidate => {
                const isExpanded = expandedCandidateId === candidate.id;
                const isSelected = selectedCandidateIds.includes(candidate.id);
                const displayName = candidate.name || candidate.fileName;
                
                if (candidate.status === 'pending' || candidate.status === 'parsing' || candidate.status === 'evaluating') {
                    return (
                        <div key={candidate.id} className="p-3 bg-slate-100 dark:bg-slate-900/50 rounded-xl flex items-center justify-between gap-4 animate-pulse">
                            <div className="flex items-center gap-4 flex-grow overflow-hidden">
                                <SpinnerIcon className="w-5 h-5 text-slate-400 flex-shrink-0" />
                                <p className="font-semibold text-slate-500 dark:text-slate-400 truncate">
                                    {candidate.status === 'parsing' ? `Parsing...` : `Evaluating...`}
                                </p>
                            </div>
                            <button onClick={() => handleDeleteCandidate(candidate.id)} className="text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors p-1 rounded-full flex-shrink-0">
                                <TrashIcon className="w-5 h-5" />
                            </button>
                        </div>
                    );
                }

                if (candidate.status === 'error') {
                    return (
                        <div key={candidate.id} className="p-3 bg-red-100 dark:bg-red-900/30 rounded-xl border border-red-400 dark:border-red-600 flex items-start justify-between gap-4">
                           <div className="flex-grow overflow-hidden">
                                <p className="font-bold text-red-700 dark:text-red-300 truncate">{candidate.fileName}</p>
                                <p className="text-sm text-red-600 dark:text-red-400 mt-1">{candidate.error}</p>
                            </div>
                            <button onClick={() => handleDeleteCandidate(candidate.id)} className="text-red-500 hover:text-red-700 dark:hover:text-red-300 transition-colors p-1 rounded-full flex-shrink-0">
                                <TrashIcon className="w-5 h-5" />
                            </button>
                        </div>
                    );
                }
                
                if (candidate.status === 'completed' && candidate.result) {
                    const score = candidate.result.score;
                    const scoreColor = score > 75 ? 'bg-green-500' : score > 50 ? 'bg-yellow-500' : 'bg-red-500';
                    return (
                        <div key={candidate.id} className="bg-white dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm transition-shadow hover:shadow-md">
                            <div
                                role="button"
                                tabIndex={0}
                                className="flex items-center p-3 gap-3 cursor-pointer"
                                onClick={() => handleToggleExpand(candidate.id)}
                            >
                                <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={(e) => { e.stopPropagation(); handleToggleSelect(candidate.id); }}
                                    className="h-5 w-5 rounded border-slate-300 dark:border-slate-500 text-blue-600 focus:ring-blue-500 cursor-pointer flex-shrink-0"
                                />
                                <span className="font-semibold text-slate-700 dark:text-slate-200 truncate flex-grow">
                                    {displayName}
                                </span>
                                <div className="flex items-center gap-2 text-sm flex-shrink-0">
                                    <span className="font-bold text-slate-600 dark:text-slate-300 w-9 text-right">{score}%</span>
                                    <div className="w-20 h-2 bg-slate-200 dark:bg-slate-600 rounded-full">
                                        <div className={`h-2 ${scoreColor} rounded-full`} style={{ width: `${score}%` }}></div>
                                    </div>
                                </div>
                                <button onClick={(e) => { e.stopPropagation(); handleDeleteCandidate(candidate.id); }} className="p-1 text-slate-400 hover:text-red-500 transition-colors rounded-full flex-shrink-0">
                                    <TrashIcon className="w-5 h-5" />
                                </button>
                                <ChevronDownIcon className={`w-5 h-5 text-slate-400 transition-transform flex-shrink-0 ${isExpanded ? 'rotate-180' : ''}`} />
                            </div>
                            {isExpanded && (
                                <div>
                                    <CandidateDetail candidate={candidate} />
                                </div>
                            )}
                        </div>
                    );
                }
                return null;
            })}
        </div>
      </div>
      <SendInviteModal 
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        onSend={handleSendInvites}
        candidates={candidatesForModal}
      />
    </div>
  );
};