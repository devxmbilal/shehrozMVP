import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import type { Candidate, JobRecord, DISCQuestion, PsychometricQuestion, CriticalThinkingQuestion, AppAction } from '../types';
import { generateAutomatedInterview, evaluateAutomatedInterview } from '../services/geminiService';
import { SpinnerIcon } from './icons/SpinnerIcon';
import { BotIcon } from './icons/BotIcon';
import { UserCircleIcon } from './icons/UserCircleIcon';
import { PsychometricChart } from './PsychometricChart';

const CheckCircleIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
    <polyline points="22 4 12 14.01 9 11.01"></polyline>
  </svg>
);

const AlertTriangleIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
    <line x1="12" y1="9" x2="12" y2="13"></line>
    <line x1="12" y1="17" x2="12.01" y2="17"></line>
  </svg>
);

const ClockIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="12" cy="12" r="10"></circle>
    <polyline points="12 6 12 12 16 14"></polyline>
  </svg>
);

const ShieldIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
  </svg>
);

interface AutomatedInterviewPanelProps {
  job: JobRecord | null;
  interviewees: Candidate[];
  setError: (error: string | null) => void;
  onMoveToManualInterview: () => void;
  dispatch: React.Dispatch<AppAction>;
}

type FormattedQuestion = (DISCQuestion & { type: 'disc' }) | (PsychometricQuestion & { type: 'psychometric' }) | (CriticalThinkingQuestion & { type: 'critical' });
type AssessmentStatus = 'not_started' | 'running' | 'submitted';
const ASSESSMENT_DURATION = 15 * 60;

export const AutomatedInterviewPanel: React.FC<AutomatedInterviewPanelProps> = ({ job, interviewees, setError, onMoveToManualInterview, dispatch }) => {
    const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState<Record<string, boolean>>({});
    const [answers, setAnswers] = useState<(string | { trait: string } | null)[]>(Array(20).fill(null));
    const [selectedCandidatesToMove, setSelectedCandidatesToMove] = useState<string[]>([]);
    const [assessmentStatus, setAssessmentStatus] = useState<AssessmentStatus>('not_started');
    const [timeLeft, setTimeLeft] = useState(ASSESSMENT_DURATION);
    const [isTabFocused, setIsTabFocused] = useState(true);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    
    useEffect(() => {
        if (!selectedCandidateId && interviewees.length > 0) {
            setSelectedCandidateId(interviewees[0].id);
        }
    }, [interviewees, selectedCandidateId]);

     useEffect(() => {
        setAnswers(Array(20).fill(null));
        setAssessmentStatus('not_started');
        setTimeLeft(ASSESSMENT_DURATION);
        if (timerRef.current) clearInterval(timerRef.current);
    }, [selectedCandidateId]);

    const selectedCandidate = useMemo(() => interviewees.find(c => c.id === selectedCandidateId), [interviewees, selectedCandidateId]);
    
    const handleSubmitInterview = useCallback(async () => {
        if (!job || !selectedCandidate || !selectedCandidate.automatedInterview) return;

        if (timerRef.current) clearInterval(timerRef.current);
        setAssessmentStatus('submitted');
        setIsLoading(prev => ({ ...prev, [selectedCandidate.id]: true }));
        setError(null);
        try {
            const result = await evaluateAutomatedInterview(job, selectedCandidate.cvText, selectedCandidate.automatedInterview, answers);
            dispatch({ type: 'UPDATE_CANDIDATE', payload: { jobId: job.id, candidateId: selectedCandidate.id, updates: { automatedInterviewResult: result, interviewStatus: 'completed' } } });
        } catch (error) {
            setError(error instanceof Error ? error.message : "Failed to evaluate interview.");
        } finally {
            setIsLoading(prev => ({ ...prev, [selectedCandidate.id]: false }));
        }
    }, [job, selectedCandidate, answers, setError, dispatch]);

    useEffect(() => {
        if (assessmentStatus === 'running') {
            timerRef.current = setInterval(() => {
                setTimeLeft(prev => {
                    if (prev <= 1) {
                        clearInterval(timerRef.current!);
                        handleSubmitInterview();
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => { if (timerRef.current) clearInterval(timerRef.current); };
    }, [assessmentStatus, handleSubmitInterview]);

    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.hidden) {
                setIsTabFocused(false);
                if (selectedCandidate && assessmentStatus === 'running' && job) {
                    const newCount = (selectedCandidate.focusLostCount || 0) + 1;
                    dispatch({ type: 'UPDATE_CANDIDATE', payload: { jobId: job.id, candidateId: selectedCandidate.id, updates: { focusLostCount: newCount } } });
                }
            } else {
                setIsTabFocused(true);
            }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    }, [selectedCandidate, assessmentStatus, job, dispatch]);

    // Anti-cheat: prevent copy/paste/cut during active assessment
    useEffect(() => {
        const preventAction = (e: Event) => {
            if (assessmentStatus === 'running') {
                e.preventDefault();
                return false;
            }
        };

        if (assessmentStatus === 'running') {
            window.addEventListener('copy', preventAction);
            window.addEventListener('paste', preventAction);
            window.addEventListener('cut', preventAction);
        }

        return () => {
            window.removeEventListener('copy', preventAction);
            window.removeEventListener('paste', preventAction);
            window.removeEventListener('cut', preventAction);
        };
    }, [assessmentStatus]);

    const allQuestions = useMemo((): FormattedQuestion[] => {
        if (!selectedCandidate?.automatedInterview) return [];
        const { discQuestions, psychometricQuestions, criticalThinkingQuestions } = selectedCandidate.automatedInterview;
        return [
            ...discQuestions.map(q => ({ ...q, type: 'disc' as const })),
            ...psychometricQuestions.map(q => ({ ...q, type: 'psychometric' as const })),
            ...criticalThinkingQuestions.map(q => ({ ...q, type: 'critical' as const })),
        ];
    }, [selectedCandidate]);
    
    const handleGenerateInterview = async (candidate: Candidate) => {
        if (!job) return;
        setIsLoading(prev => ({ ...prev, [candidate.id]: true }));
        try {
            const interview = await generateAutomatedInterview(job, candidate.cvText);
            dispatch({ type: 'UPDATE_CANDIDATE', payload: { jobId: job.id, candidateId: candidate.id, updates: { automatedInterview: interview, interviewStatus: 'in_progress' } } });
        } catch (error) {
            setError(error instanceof Error ? error.message : "Failed to generate interview.");
        } finally {
            setIsLoading(prev => ({ ...prev, [candidate.id]: false }));
        }
    };

    const handleAnswerChange = (index: number, val: any) => {
        setAnswers(prev => {
            const newAnswers = [...prev];
            newAnswers[index] = val;
            return newAnswers;
        });
    };

    const handleMoveToManual = () => {
        if (selectedCandidatesToMove.length === 0 || !job) return;
        dispatch({ type: 'UPDATE_CANDIDATES_STAGE', payload: { jobId: job.id, candidateIds: selectedCandidatesToMove, stage: 'manual_interview' } });
        setSelectedCandidatesToMove([]);
        onMoveToManualInterview();
    };

    const renderCandidateState = (candidate: Candidate) => {
        const loading = isLoading[candidate.id];
        switch(candidate.interviewStatus) {
            case 'pending_generation':
                return (
                    <div className="text-center p-8">
                        <button onClick={() => handleGenerateInterview(candidate)} disabled={loading} className="bg-blue-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-blue-700 disabled:bg-blue-400 transition-colors">
                           {loading ? <SpinnerIcon /> : <BotIcon />} {loading ? 'Generating...' : 'Generate Assessment'}
                        </button>
                    </div>
                );
            case 'in_progress':
                if (assessmentStatus === 'not_started') {
                    return (
                        <div className="max-w-2xl mx-auto p-8 animate-fade-in">
                            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-2xl p-8 shadow-sm">
                                <div className="flex items-center gap-3 mb-6">
                                    <ShieldIcon className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                                    <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-100">AI Assessment Instructions</h3>
                                </div>
                                
                                <div className="space-y-6 text-slate-600 dark:text-slate-300 mb-8">
                                    <p className="font-medium text-lg text-slate-700 dark:text-slate-200">Please read carefully before starting:</p>
                                    
                                    <div className="grid grid-cols-1 gap-4">
                                        <div className="flex gap-4 p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                                            <ClockIcon className="w-6 h-6 text-blue-500 flex-shrink-0" />
                                            <div>
                                                <p className="font-bold text-slate-800 dark:text-slate-100 text-sm">Time-Bound Assessment</p>
                                                <p className="text-sm">You have exactly <strong>15 minutes</strong> to complete all 20 questions. The timer starts as soon as you proceed.</p>
                                            </div>
                                        </div>
                                        
                                        <div className="flex gap-4 p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                                            <AlertTriangleIcon className="w-6 h-6 text-yellow-500 flex-shrink-0" />
                                            <div>
                                                <p className="font-bold text-slate-800 dark:text-slate-100 text-sm">Focus Monitoring</p>
                                                <p className="text-sm">Leaving this tab, minimizing the window, or navigating away will be <strong>monitored and logged</strong>. Please remain on this page.</p>
                                            </div>
                                        </div>

                                        <div className="flex gap-4 p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                                            <CheckCircleIcon className="w-6 h-6 text-green-500 flex-shrink-0" />
                                            <div>
                                                <p className="font-bold text-slate-800 dark:text-slate-100 text-sm">Integrity Measures</p>
                                                <p className="text-sm">Copying, pasting, and cutting are strictly <strong>disabled</strong>. Any attempt to bypass these measures will be flagged.</p>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <p className="text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/50 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
                                        By clicking "Start", you agree that your responses and browser focus status will be recorded for evaluation purposes.
                                    </p>
                                </div>

                                <button 
                                    onClick={() => setAssessmentStatus('running')} 
                                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-8 rounded-xl text-lg shadow-lg transition-all active:scale-[0.98]"
                                >
                                    I Understand, Start Assessment
                                </button>
                            </div>
                        </div>
                    );
                }
                return (
                    <div className="relative" style={{ userSelect: 'none' }}>
                        {!isTabFocused && <div className="absolute inset-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm z-20 flex flex-col items-center justify-center text-center p-4">
                            <AlertTriangleIcon className="w-16 h-16 text-yellow-500 mb-4" />
                            <h3 className="text-2xl font-bold">Focus Warning</h3>
                            <p className="mt-2 text-slate-600 dark:text-slate-300">Returning to assessment...</p>
                        </div>}
                        <div className="sticky top-0 bg-white dark:bg-slate-800 z-10 p-4 mb-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center rounded-t-lg shadow-sm">
                            <h3 className="text-xl font-bold">Assessment</h3>
                            <div className="flex items-center gap-3">
                                <ClockIcon className={`w-5 h-5 ${timeLeft < 60 ? 'text-red-500 animate-pulse' : 'text-slate-400'}`} />
                                <div className={`font-mono text-xl font-bold ${timeLeft < 60 ? 'text-red-500' : 'text-slate-700 dark:text-slate-200'}`}>
                                    {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
                                </div>
                            </div>
                        </div>
                        <div className="space-y-6 pb-20 p-4">
                            {allQuestions.map((q, index) => (
                                <div key={index} className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-slate-200 dark:border-slate-700">
                                    <p className="font-semibold mb-2 text-slate-700 dark:text-slate-300">Question {index + 1}</p>
                                    <p className="text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">{q.question}</p>
                                    {(q.type === 'disc' || q.type === 'psychometric') && q.options && (
                                        <div className="space-y-2">
                                            {q.options.map((opt, i) => {
                                                const text = typeof opt === 'string' ? opt : opt.text;
                                                const value = q.type === 'disc' ? { trait: opt.trait } : text;
                                                return (
                                                    <label key={i} className="flex items-center gap-3 p-3 rounded-lg border border-transparent hover:border-blue-200 dark:hover:border-blue-900/50 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors group">
                                                        <input type="radio" name={`q-${index}`} onChange={() => handleAnswerChange(index, value)} className="w-5 h-5 text-blue-600 focus:ring-blue-500" />
                                                        <span className="text-slate-700 dark:text-slate-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{text}</span>
                                                    </label>
                                                )
                                            })}
                                        </div>
                                    )}
                                    {q.type === 'critical' && (
                                        <textarea 
                                            placeholder="Type your response here..." 
                                            onPaste={(e) => e.preventDefault()}
                                            onCopy={(e) => e.preventDefault()}
                                            onChange={(e) => handleAnswerChange(index, e.target.value)} 
                                            className="w-full h-32 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-xl p-4 text-sm focus:ring-2 focus:ring-blue-500 transition-shadow resize-none" 
                                        />
                                    )}
                                </div>
                            ))}
                        </div>
                        <div className="sticky bottom-0 bg-white dark:bg-slate-800 z-10 p-4 mt-4 border-t border-slate-200 dark:border-slate-700 rounded-b-lg">
                            <button onClick={handleSubmitInterview} disabled={loading} className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-xl shadow-lg transition-all active:scale-[0.98] flex items-center justify-center gap-2">
                                {loading ? <SpinnerIcon className="w-5 h-5" /> : <CheckCircleIcon className="w-5 h-5" />} 
                                {loading ? 'Submitting...' : 'Submit Assessment'}
                            </button>
                        </div>
                    </div>
                );
            case 'completed':
                const result = candidate.automatedInterviewResult;
                if (!result) return <p>No result found.</p>;
                return (
                    <div className="space-y-6">
                        <div className="flex justify-between items-start">
                             <h3 className="text-xl font-bold">Assessment Results</h3>
                             <p className="text-3xl font-bold text-blue-600">{result.overallScore}%</p>
                        </div>
                        <p className="text-sm p-4 bg-slate-50 dark:bg-slate-900/50 rounded-lg leading-relaxed border border-slate-200 dark:border-slate-700">{result.summary}</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-slate-200 dark:border-slate-700">
                                <h4 className="font-semibold mb-2">Behavioral Profile (DISC)</h4>
                                {result.discProfile && <PsychometricChart analysis={result.discProfile} />}
                            </div>
                             <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-lg space-y-2 border border-slate-200 dark:border-slate-700">
                                <h4 className="font-semibold mb-2">Cognitive Analysis</h4>
                                {result.cognitiveAnalysis && Object.entries(result.cognitiveAnalysis).map(([key, value]) => (
                                    <div key={key} className="text-sm">
                                        <div className="flex justify-between mb-1"><span className="capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</span><span>{value}%</span></div>
                                        <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2"><div className="bg-blue-500 h-2 rounded-full transition-all duration-1000" style={{width: `${value}%`}}></div></div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )
            default: return <p>Unknown state.</p>
        }
    }

    return (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start animate-fade-in">
             <aside className="lg:col-span-1 bg-white dark:bg-slate-800/50 p-4 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700">
                <h3 className="font-bold text-lg mb-4 text-slate-800 dark:text-slate-100">Interviewees</h3>
                <div className="space-y-2">
                    {interviewees.map(c => (
                        <button key={c.id} onClick={() => setSelectedCandidateId(c.id)} className={`w-full text-left p-3 rounded-lg transition-all ${selectedCandidateId === c.id ? 'bg-blue-100 dark:bg-blue-900/50 shadow-sm border-l-4 border-blue-500' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
                           <p className="font-semibold truncate text-slate-800 dark:text-slate-200">{c.name || c.fileName}</p>
                           <p className="text-xs text-slate-500 capitalize">{c.interviewStatus?.replace(/_/g, ' ')}</p>
                        </button>
                    ))}
                </div>
                {interviewees.some(c => c.interviewStatus === 'completed') && <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-700">
                    <h4 className="font-semibold mb-2">Move to Next Stage</h4>
                    {interviewees.filter(c => c.interviewStatus === 'completed').map(c => (
                        <label key={c.id} className="flex items-center gap-3 p-2 cursor-pointer group">
                            <input type="checkbox" checked={selectedCandidatesToMove.includes(c.id)} onChange={() => setSelectedCandidatesToMove(prev => prev.includes(c.id) ? prev.filter(id => id !== c.id) : [...prev, c.id])} className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500" />
                            <span className="text-sm truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{c.name || c.fileName}</span>
                        </label>
                    ))}
                    <button onClick={handleMoveToManual} disabled={selectedCandidatesToMove.length === 0} className="w-full mt-3 bg-slate-700 hover:bg-slate-800 text-white font-semibold py-2 px-4 rounded-lg transition-colors disabled:bg-slate-400">
                        Move ({selectedCandidatesToMove.length}) to Manual
                    </button>
                </div>}
            </aside>
             <main className="lg:col-span-3 bg-white dark:bg-slate-800/50 p-6 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 min-h-[400px]">
                {selectedCandidate ? renderCandidateState(selectedCandidate) : <p className="text-center text-slate-500 py-12">Select a candidate.</p>}
            </main>
        </div>
    );
}