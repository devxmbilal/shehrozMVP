'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { interviewsApi } from '@/lib/api';
import { Interview } from '@/types';

export default function InterviewWorkspacePage() {
    const params = useParams();
    const router = useRouter();
    const [interview, setInterview] = useState<Interview | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [notes, setNotes] = useState('');

    useEffect(() => {
        const fetchInterview = async () => {
            try {
                const res = await interviewsApi.get(params.id as string);
                setInterview(res.data.interview);
                setNotes(res.data.interview.notes || '');
            } catch (error) {
                console.error('Failed to fetch interview:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchInterview();
    }, [params.id]);

    const handleScoreChange = (index: number, score: number) => {
        if (!interview) return;
        const newQuestions = [...interview.questions];
        newQuestions[index] = { ...newQuestions[index], score };
        setInterview({ ...interview, questions: newQuestions });
    };

    const handleAnswerChange = (index: number, answer: string) => {
        if (!interview) return;
        const newQuestions = [...interview.questions];
        newQuestions[index] = { ...newQuestions[index], answer };
        setInterview({ ...interview, questions: newQuestions });
    };

    const handleSave = async () => {
        if (!interview) return;
        setSaving(true);
        try {
            const avgScore = interview.questions.reduce((sum, q) => sum + (q.score || 0), 0) /
                interview.questions.filter(q => q.score).length || 0;

            await interviewsApi.updateScores(interview._id, {
                questions: interview.questions,
                notes,
                overallScore: Math.round(avgScore * 20), // Convert 1-5 to 0-100
            });
            alert('Saved successfully!');
        } catch (error) {
            console.error('Failed to save:', error);
        } finally {
            setSaving(false);
        }
    };

    const handleComplete = async (status: string) => {
        if (!interview) return;
        await handleSave();
        try {
            await interviewsApi.complete(interview._id, status);
            router.push('/interviews');
        } catch (error) {
            console.error('Failed to complete:', error);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
        );
    }

    if (!interview) return <div>Interview not found</div>;

    const candidate = interview.candidate as any;

    return (
        <div className="animate-fadeIn max-w-4xl mx-auto">
            {/* Header */}
            <div className="mb-8">
                <button onClick={() => router.back()} className="text-slate-400 hover:text-white mb-2">
                    ← Back
                </button>
                <h1 className="text-3xl font-bold text-white">Interview: {candidate?.name}</h1>
                <p className="text-slate-400 mt-1">{candidate?.email}</p>
            </div>

            {/* Questions */}
            <div className="space-y-6 mb-8">
                {interview.questions.map((q, index) => (
                    <div key={index} className="card">
                        <div className="flex items-start justify-between mb-4">
                            <h3 className="text-lg font-medium text-white flex-1">
                                Q{index + 1}: {q.question}
                            </h3>
                            <div className="flex gap-1 ml-4">
                                {[1, 2, 3, 4, 5].map((score) => (
                                    <button
                                        key={score}
                                        onClick={() => handleScoreChange(index, score)}
                                        className={`w-8 h-8 rounded-full font-bold transition-all ${q.score === score
                                                ? 'bg-blue-600 text-white'
                                                : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
                                            }`}
                                    >
                                        {score}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <textarea
                            value={q.answer || ''}
                            onChange={(e) => handleAnswerChange(index, e.target.value)}
                            className="input min-h-[100px]"
                            placeholder="Notes on candidate's answer..."
                        />
                    </div>
                ))}
            </div>

            {/* Overall Notes */}
            <div className="card mb-8">
                <h3 className="text-lg font-medium text-white mb-4">Overall Notes</h3>
                <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="input min-h-[150px]"
                    placeholder="General observations, red flags, strengths..."
                />
            </div>

            {/* Actions */}
            <div className="flex justify-between items-center">
                <button onClick={handleSave} disabled={saving} className="btn btn-secondary">
                    {saving ? 'Saving...' : '💾 Save Progress'}
                </button>
                <div className="flex gap-3">
                    <button onClick={() => handleComplete('REJECTED')} className="btn btn-danger">
                        ❌ Reject
                    </button>
                    <button onClick={() => handleComplete('SHORTLISTED')} className="btn btn-ghost">
                        📋 Shortlist
                    </button>
                    <button onClick={() => handleComplete('SELECTED')} className="btn btn-primary">
                        ✅ Select
                    </button>
                </div>
            </div>
        </div>
    );
}
