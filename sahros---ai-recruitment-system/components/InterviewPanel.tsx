import React, { useState, useMemo, useEffect, useRef } from 'react';
import type { Candidate, JobRecord, CategorizedQuestions, HiringStatus, SkillMatch, InterviewQuestionData, AppAction } from '../types';
import { ScoreSelector } from './ScoreSelector';
import { generateAnswerPointers, regenerateQuestion } from '../services/geminiService';
import { SpinnerIcon } from './icons/SpinnerIcon';
import { LightbulbIcon } from './icons/LightbulbIcon';
import { ChevronDownIcon } from './icons/ChevronDownIcon';
import { UserCircleIcon } from './icons/UserCircleIcon';
import { RefreshCwIcon } from './icons/RefreshCwIcon';
import { PlusIcon } from './icons/PlusIcon';
import { calculateOverallScore } from '../utils/scoring';

const getScoreColorClass = (score: number | null | undefined): string => {
  if (score === null || score === undefined) return 'text-slate-500';
  if (score > 75) return 'text-green-600 dark:text-green-400 font-bold';
  if (score > 50) return 'text-yellow-500 dark:text-yellow-400 font-bold';
  return 'text-red-500 dark:text-red-400 font-bold';
};

const getStatusBadgeColor = (status: HiringStatus) => {
    switch (status) {
        case 'selected': return 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300';
        case 'shortlisted': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300';
        case 'not selected': return 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300';
        default: return 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300';
    }
};

const allCategories: (keyof CategorizedQuestions)[] = ['technical', 'functional', 'behavioural', 'leadership'];

interface InterviewPanelProps {
  job: JobRecord | null;
  interviewees: Candidate[];
  setError: (error: string | null) => void;
  dispatch: React.Dispatch<AppAction>;
}

const QuestionEvaluator: React.FC<{
    jobId: string;
    candidate: Candidate;
    question: string;
    category: keyof CategorizedQuestions;
    questionIndex: number;
    dispatch: React.Dispatch<AppAction>;
    isCustom?: boolean;
}> = ({ jobId, candidate, question, category, questionIndex, dispatch, isCustom }) => {
    const [isLoadingPointers, setIsLoadingPointers] = useState(false);
    const [isRegenerating, setIsRegenerating] = useState(false);
    const [showPointers, setShowPointers] = useState(false);
    
    const interviewData = candidate.interviewData?.[category][questionIndex];
    const hasPointers = !!interviewData?.pointers;
    
    const handleUpdate = (updates: Partial<InterviewQuestionData>) => {
        dispatch({ type: 'UPDATE_INTERVIEW_DATA', payload: { jobId, candidateId: candidate.id, category, questionIndex, updates } });
    };

    const handleTogglePointers = async () => {
        if (hasPointers) { setShowPointers(!showPointers); return; }
        setIsLoadingPointers(true);
        try {
            const pointers = await generateAnswerPointers(jobId, candidate.cvText, question);
            handleUpdate({ pointers: pointers.join('\n- ') });
            setShowPointers(true);
        } catch (error) { console.error(error); } finally { setIsLoadingPointers(false); }
    };

    const handleRegenerate = async () => {
        setIsRegenerating(true);
        try {
            const existing = candidate.interviewData?.[category].map(q => q.question) || [];
            const newQ = await regenerateQuestion(jobId, candidate.cvText, category, existing);
            dispatch({ type: 'UPDATE_QUESTION', payload: { jobId, candidateId: candidate.id, category, questionIndex, newQuestion: newQ } });
        } catch(error) { console.error(error); } finally { setIsRegenerating(false); }
    }
    
    return (
        <div className={`p-4 rounded-lg border space-y-4 ${isCustom ? 'bg-blue-50/50 dark:bg-blue-900/10 border-blue-200 dark:border-blue-800' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>
            <div className="flex justify-between items-start gap-2">
                <div className="flex flex-col gap-1">
                    {isCustom && <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Custom Question</span>}
                    <p className="font-semibold text-slate-700 dark:text-slate-300">{question}</p>
                </div>
                {!isCustom && (
                    <button onClick={handleRegenerate} disabled={isRegenerating} className="p-1 text-slate-400 hover:text-blue-500 transition-colors">
                        {isRegenerating ? <SpinnerIcon className="w-5 h-5"/> : <RefreshCwIcon className="w-5 h-5"/>}
                    </button>
                )}
            </div>
            {!isCustom && (
                <button onClick={handleTogglePointers} disabled={isLoadingPointers} className="flex items-center gap-2 text-sm text-blue-600 font-semibold hover:underline">
                    {isLoadingPointers ? <SpinnerIcon className="w-4 h-4" /> : <LightbulbIcon className="w-4 h-4" />} {showPointers ? 'Hide Pointers' : 'Show Pointers'}
                </button>
            )}
            {showPointers && hasPointers && (
                <div className="p-3 bg-blue-50 dark:bg-blue-900/30 rounded-md">
                    <ul className="list-disc list-inside text-sm text-blue-600">
                      {interviewData.pointers.split('\n- ').map((p, i) => <li key={i}>{p}</li>)}
                    </ul>
                </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Score (1-5)</label>
                    <ScoreSelector score={interviewData?.score} onChange={(score) => handleUpdate({ score })} />
                </div>
                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Observations / Evidence</label>
                    <textarea value={interviewData?.notes || ''} onChange={(e) => handleUpdate({ notes: e.target.value })} placeholder="Record candidate response or specific evidence..." className="w-full h-24 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all" />
                </div>
            </div>
        </div>
    );
};

export const InterviewPanel: React.FC<InterviewPanelProps> = ({ job, interviewees, setError, dispatch }) => {
    const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
    const [collapsedCategories, setCollapsedCategories] = useState<Set<keyof CategorizedQuestions>>(new Set(allCategories));
    const [customQuestionInputs, setCustomQuestionInputs] = useState<Record<string, string>>({});

    useEffect(() => {
        if (!selectedCandidateId && interviewees.length > 0) setSelectedCandidateId(interviewees[0].id);
    }, [interviewees, selectedCandidateId]);

    const selectedCandidate = useMemo(() => interviewees.find(c => c.id === selectedCandidateId), [interviewees, selectedCandidateId]);
    const overallScore = useMemo(() => selectedCandidate ? calculateOverallScore(selectedCandidate) : 0, [selectedCandidate]);

    const handleAddCustomQuestion = (category: keyof CategorizedQuestions) => {
        if (!selectedCandidate || !job) return;
        const inputKey = `${selectedCandidate.id}-${category}`;
        const questionText = customQuestionInputs[inputKey];
        if (!questionText || !questionText.trim()) return;

        dispatch({
            type: 'ADD_CUSTOM_QUESTION',
            payload: {
                jobId: job.id,
                candidateId: selectedCandidate.id,
                category,
                question: questionText.trim()
            }
        });

        setCustomQuestionInputs(prev => ({ ...prev, [inputKey]: '' }));
    };

    if (!job) return <p className="text-center py-12">No active job.</p>;
    if (interviewees.length === 0) return <p className="text-center py-12 text-slate-500">No candidates in interview stage.</p>;

    return (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start animate-fade-in">
            <aside className="lg:col-span-1 bg-white dark:bg-slate-800/50 p-4 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 sticky top-4">
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                    <UserCircleIcon className="w-5 h-5 text-blue-500" />
                    Interviewees
                </h3>
                <div className="space-y-2">
                    {interviewees.map(c => (
                        <button key={c.id} onClick={() => setSelectedCandidateId(c.id)} className={`w-full text-left p-3 rounded-xl transition-all ${selectedCandidateId === c.id ? 'bg-blue-100 dark:bg-blue-900/50 shadow-sm ring-1 ring-blue-500/20' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
                            <p className="font-semibold truncate text-slate-800 dark:text-slate-100">{c.name || c.fileName}</p>
                            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex justify-between mt-1">
                                <span>CV: {c.result?.score}%</span>
                                <span>INT: {calculateOverallScore(c)}%</span>
                            </div>
                        </button>
                    ))}
                </div>
            </aside>
            <main className="lg:col-span-3 space-y-6">
                 {selectedCandidate && (
                    <div className="bg-white dark:bg-slate-800/50 p-6 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700">
                        <div className="flex justify-between items-center mb-6 pb-6 border-b border-slate-200 dark:border-slate-700">
                            <div>
                                <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">{selectedCandidate.name || selectedCandidate.fileName}</h2>
                                <p className="text-sm text-slate-500 mt-1">Reviewing interview performance</p>
                            </div>
                            <div className="text-right">
                                <p className={`text-4xl font-black ${getScoreColorClass(overallScore)}`}>{overallScore}%</p>
                                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Normalised score</p>
                            </div>
                        </div>

                        <div className="mb-8">
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-3">Decision Status</label>
                            <div className="flex flex-wrap gap-2">
                                {['shortlisted', 'selected', 'not selected'].map(s => (
                                    <button 
                                        key={s} 
                                        onClick={() => dispatch({ type: 'SET_HIRING_STATUS', payload: { jobId: job.id, candidateId: selectedCandidate.id, status: s as HiringStatus } })} 
                                        className={`px-6 py-2.5 text-xs font-bold uppercase tracking-wider rounded-full transition-all border ${selectedCandidate.hiringStatus === s ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-500/30' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400'}`}
                                    >
                                        {s}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-4">
                            {selectedCandidate.result && allCategories.map(cat => {
                                const isCollapsed = collapsedCategories.has(cat);
                                const categoryQuestions = selectedCandidate.interviewData?.[cat] || [];
                                const inputKey = `${selectedCandidate.id}-${cat}`;

                                return (
                                    <div key={cat} className="group overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
                                        <button 
                                            onClick={() => setCollapsedCategories(prev => { const n = new Set(prev); isCollapsed ? n.delete(cat) : n.add(cat); return n; })} 
                                            className={`w-full flex justify-between items-center p-4 font-bold uppercase text-xs tracking-widest transition-colors ${isCollapsed ? 'bg-slate-50 dark:bg-slate-800/80 text-slate-600' : 'bg-blue-50 dark:bg-blue-900/20 text-blue-600'}`}
                                        >
                                            <span className="flex items-center gap-2">
                                                {cat} Assessment 
                                                <span className="bg-white dark:bg-slate-800 px-2 py-0.5 rounded text-[10px] ring-1 ring-slate-200 dark:ring-slate-700">{categoryQuestions.length}</span>
                                            </span>
                                            <ChevronDownIcon className={`w-4 h-4 transition-transform duration-300 ${isCollapsed ? '' : 'rotate-180'}`} />
                                        </button>
                                        {!isCollapsed && (
                                            <div className="p-4 space-y-4 animate-fade-in bg-white dark:bg-slate-900/40">
                                                {categoryQuestions.map((q, i) => (
                                                    <QuestionEvaluator 
                                                        key={i} 
                                                        jobId={job.id} 
                                                        candidate={selectedCandidate} 
                                                        question={q.question} 
                                                        category={cat} 
                                                        questionIndex={i} 
                                                        dispatch={dispatch} 
                                                        isCustom={q.isCustom}
                                                    />
                                                ))}

                                                {/* Add Custom Question Row */}
                                                <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                                                    <div className="flex gap-2">
                                                        <input 
                                                            type="text" 
                                                            value={customQuestionInputs[inputKey] || ''}
                                                            onChange={(e) => setCustomQuestionInputs(prev => ({ ...prev, [inputKey]: e.target.value }))}
                                                            placeholder={`Add a custom ${cat} question...`}
                                                            className="flex-grow bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                                                            onKeyDown={(e) => e.key === 'Enter' && handleAddCustomQuestion(cat)}
                                                        />
                                                        <button 
                                                            onClick={() => handleAddCustomQuestion(cat)}
                                                            className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-lg shadow-sm transition-colors"
                                                            title="Add Question"
                                                        >
                                                            <PlusIcon className="w-5 h-5" />
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                 )}
            </main>
        </div>
    );
};