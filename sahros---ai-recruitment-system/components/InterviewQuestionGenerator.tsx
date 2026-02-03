import React, { useState, useEffect } from 'react';
import type { Candidate, CategorizedQuestions } from '../types';
import { regenerateQuestion } from '../services/geminiService';
import { SpinnerIcon } from './icons/SpinnerIcon';
import { PlusIcon } from './icons/PlusIcon';

// This component was previously inside CandidateDetail.tsx
const QuestionCategory: React.FC<{ title: string; questions: string[]; onGenerateMore: () => void; isLoading: boolean; }> = ({ title, questions, onGenerateMore, isLoading }) => (
    <div>
        <h4 className="font-semibold text-md capitalize text-slate-600 dark:text-slate-300 mb-2">{title}</h4>
        <ul className="space-y-2">
            {questions.map((q, index) => (
                <li key={index} className="flex items-start">
                    <span className="text-sky-500 font-bold mr-2">{index + 1}.</span>
                    <span className="text-slate-600 dark:text-slate-400 text-sm">{q}</span>
                </li>
            ))}
        </ul>
        <button onClick={onGenerateMore} disabled={isLoading} className="mt-3 flex items-center gap-2 text-sm text-indigo-600 dark:text-indigo-400 font-semibold hover:text-indigo-800 dark:hover:text-indigo-200 disabled:opacity-50 disabled:cursor-wait">
            {isLoading ? <><SpinnerIcon className="w-4 h-4" /> Generating...</> : <><PlusIcon className="w-4 h-4" /> Generate More</>}
        </button>
    </div>
);

interface InterviewQuestionGeneratorProps {
    candidates: Candidate[];
    selectedCandidateIds: string[];
    jobDescription: string;
    onUpdateQuestions: (candidateId: string, category: keyof CategorizedQuestions, newQuestions: string[]) => void;
}

export const InterviewQuestionGenerator: React.FC<InterviewQuestionGeneratorProps> = ({ candidates, selectedCandidateIds, jobDescription, onUpdateQuestions }) => {
    const [viewingCandidateId, setViewingCandidateId] = useState<string | null>(null);
    const [loadingCategory, setLoadingCategory] = useState<keyof CategorizedQuestions | null>(null);

    const selectedCandidates = candidates.filter(c => selectedCandidateIds.includes(c.id) && c.status === 'completed');

    useEffect(() => {
        if (!selectedCandidateIds.includes(viewingCandidateId || '')) {
            setViewingCandidateId(selectedCandidates.length > 0 ? selectedCandidates[0].id : null);
        }
    }, [selectedCandidateIds, viewingCandidateId, selectedCandidates]);

    const viewingCandidate = candidates.find(c => c.id === viewingCandidateId);

    const handleGenerateMore = async (category: keyof CategorizedQuestions) => {
        if (!viewingCandidate || !viewingCandidate.result) return;
        setLoadingCategory(category);
        try {
            // FIX: Replaced `generateMoreQuestions` with `regenerateQuestion` and updated logic to handle single question response.
            // `regenerateQuestion` returns a single string, which is then added to the existing list of questions.
            const newQuestion = await regenerateQuestion(
                jobDescription, 
                viewingCandidate.cvText, 
                category, 
                viewingCandidate.result.questions[category]
            );
            const updatedQuestions = [...viewingCandidate.result.questions[category], newQuestion];
            onUpdateQuestions(viewingCandidate.id, category, updatedQuestions);
        } catch (error) {
            console.error("Failed to generate more questions", error);
            // Optionally, set an error state to show in the UI
        } finally {
            setLoadingCategory(null);
        }
    };

    if (selectedCandidates.length === 0) {
        return null;
    }

    return (
        <div className="mt-2 p-4 bg-slate-100 dark:bg-slate-900/50 rounded-xl animate-fade-in">
            <h3 className="text-lg font-semibold mb-4 text-slate-700 dark:text-slate-300">Suggested Interview Questions</h3>

            {selectedCandidates.length > 1 && (
                <div className="mb-4">
                    <label htmlFor="candidate-select" className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Viewing questions for:
                    </label>
                    <select
                        id="candidate-select"
                        value={viewingCandidateId || ''}
                        onChange={(e) => setViewingCandidateId(e.target.value)}
                        className="w-full bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg p-2 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
                    >
                        {selectedCandidates.map(c => (
                            <option key={c.id} value={c.id}>{c.fileName}</option>
                        ))}
                    </select>
                </div>
            )}

            {viewingCandidate && viewingCandidate.result ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                    <QuestionCategory title="Technical" questions={viewingCandidate.result.questions.technical} onGenerateMore={() => handleGenerateMore('technical')} isLoading={loadingCategory === 'technical'} />
                    <QuestionCategory title="Functional" questions={viewingCandidate.result.questions.functional} onGenerateMore={() => handleGenerateMore('functional')} isLoading={loadingCategory === 'functional'} />
                    <QuestionCategory title="Behavioural" questions={viewingCandidate.result.questions.behavioural} onGenerateMore={() => handleGenerateMore('behavioural')} isLoading={loadingCategory === 'behavioural'} />
                    <QuestionCategory title="Leadership" questions={viewingCandidate.result.questions.leadership} onGenerateMore={() => handleGenerateMore('leadership')} isLoading={loadingCategory === 'leadership'} />
                </div>
            ) : (
                <p className="text-slate-500 dark:text-slate-400">Select a candidate to see their questions.</p>
            )}
        </div>
    );
};
