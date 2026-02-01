'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

interface Question {
    id: string;
    question: string;
    options: string[];
    category: string;
}

function AssessmentContent() {
    const searchParams = useSearchParams();
    const candidateId = searchParams.get('id');

    const [timeLeft, setTimeLeft] = useState(600); // 10 mins
    const [tabSwitches, setTabSwitches] = useState(0);
    const [isThinking, setIsThinking] = useState(false);
    const [completed, setCompleted] = useState(false);
    const [score, setScore] = useState(0);
    const [questions, setQuestions] = useState<Question[]>([]);
    const [answers, setAnswers] = useState<Record<string, number>>({});
    const [loading, setLoading] = useState(true);

    // Fetch questions
    useEffect(() => {
        const fetchQuestions = async () => {
            try {
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/public/assessment/questions`);
                const data = await res.json();
                setQuestions(data.questions || []);
            } catch (error) {
                console.error('Failed to fetch questions');
            } finally {
                setLoading(false);
            }
        };
        fetchQuestions();
    }, []);

    // 🕒 TIMER LOGIC
    useEffect(() => {
        if (timeLeft <= 0 || completed || loading) return;
        const timer = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
        return () => clearInterval(timer);
    }, [timeLeft, completed, loading]);

    // 🛡️ ANTI-CHEAT LOGIC
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.hidden && !completed) {
                setTabSwitches(prev => prev + 1);
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    }, [completed]);

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    };

    const handleSubmit = async () => {
        if (!candidateId) {
            alert('Candidate ID missing');
            return;
        }

        setIsThinking(true);
        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/public/assessment/${candidateId}/submit`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    answers,
                    timeTaken: 600 - timeLeft,
                    tabSwitches
                })
            });
            const result = await response.json();
            setScore(result.score);
            setCompleted(true);
        } catch (error) {
            console.error('Submit failed:', error);
            alert('Failed to submit. Please try again.');
        } finally {
            setIsThinking(false);
        }
    };

    if (loading) return <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 text-white">Loading Assessment...</div>;

    if (completed) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
                <div className="card max-w-lg text-center p-10 animate-scaleIn border-green-500/20">
                    <div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                        <svg className="w-10 h-10 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>
                    </div>
                    <h1 className="text-3xl font-bold text-white mb-2">Assessment Complete</h1>
                    <p className="text-slate-400 mb-6">Your responses and technical behavior have been recorded for AI scoring.</p>

                    <div className="bg-slate-900 rounded-lg p-6 text-left mb-6 border border-slate-800">
                        <div className="flex justify-between items-center mb-4">
                            <span className="text-slate-500">Your Technical Score:</span>
                            <span className={`text-3xl font-bold ${score >= 70 ? 'text-green-400' : 'text-yellow-400'}`}>{score}%</span>
                        </div>
                        <div className="h-2 bg-slate-800 rounded-full overflow-hidden mb-6">
                            <div className="h-full bg-blue-500 transition-all duration-1000" style={{ width: `${score}%` }}></div>
                        </div>

                        <div className="space-y-3 pt-4 border-t border-slate-800">
                            <div className="flex justify-between text-sm">
                                <span className="text-slate-500">Security Index:</span>
                                <span className={tabSwitches > 0 ? 'text-yellow-400' : 'text-green-400'}>{tabSwitches === 0 ? 'Excellent (Clean)' : `Flagged (${tabSwitches} switches)`}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-slate-500">Time Taken:</span>
                                <span className="text-white">{formatTime(600 - timeLeft)}</span>
                            </div>
                        </div>
                    </div>

                    <p className="text-sm text-slate-500">
                        Our recruiters have been notified of your score. You may close this window.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-950 text-slate-200 p-4 md:p-8">
            <div className="max-w-4xl mx-auto">
                {/* Header with Timer */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 sticky top-0 bg-slate-950/90 backdrop-blur-lg py-4 z-10 border-b border-slate-800">
                    <div>
                        <h1 className="text-2xl font-bold text-white">Technical Assessment</h1>
                        <p className="text-sm text-slate-500">SAHROS Automated Screening Layer</p>
                    </div>
                    <div className="flex items-center gap-6">
                        <div className="text-right">
                            <p className="text-[10px] uppercase font-bold text-slate-500 tracking-widest">Time Remaining</p>
                            <p className={`text-2xl font-mono font-bold ${timeLeft < 60 ? 'text-red-500 animate-pulse' : 'text-blue-400'}`}>
                                {formatTime(timeLeft)}
                            </p>
                        </div>
                        <div className="h-px w-8 bg-slate-800 md:h-10 md:w-px"></div>
                        <div className="text-right">
                            <p className="text-[10px] uppercase font-bold text-slate-500 tracking-widest">Integrity Status</p>
                            <p className={`text-lg font-bold ${tabSwitches > 0 ? 'text-yellow-500' : 'text-green-500'}`}>
                                {tabSwitches > 0 ? `FLAGGED (${tabSwitches})` : 'SECURE'}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="space-y-8">
                    {questions.map((q, idx) => (
                        <div key={q.id} className="card bg-slate-900/40 border-slate-800 p-6 hover:border-slate-700 transition-colors">
                            <div className="flex items-start gap-4 mb-6">
                                <span className="flex-shrink-0 w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center font-bold text-sm border border-blue-500/20">{idx + 1}</span>
                                <h3 className="text-xl font-medium text-white pt-0.5 leading-relaxed">{q.question}</h3>
                            </div>

                            <div className="space-y-3 ml-12">
                                {q.options.map((option, optIdx) => (
                                    <label
                                        key={optIdx}
                                        className={`flex items-center p-4 rounded-xl border transition-all cursor-pointer group ${answers[q.id] === optIdx
                                            ? 'bg-blue-500/10 border-blue-500/50 text-blue-400'
                                            : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-600'
                                            }`}
                                    >
                                        <input
                                            type="radio"
                                            name={`question-${q.id}`}
                                            className="hidden"
                                            onChange={() => setAnswers({ ...answers, [q.id]: optIdx })}
                                        />
                                        <div className={`w-5 h-5 rounded-full border-2 mr-4 flex items-center justify-center transition-all ${answers[q.id] === optIdx ? 'border-blue-500 bg-blue-500' : 'border-slate-700 group-hover:border-slate-500'
                                            }`}>
                                            {answers[q.id] === optIdx && <div className="w-2 h-2 rounded-full bg-white"></div>}
                                        </div>
                                        <span className="text-lg">{option}</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>

                <div className="mt-16 mb-24 text-center">
                    <button
                        onClick={handleSubmit}
                        disabled={isThinking || Object.keys(answers).length < questions.length}
                        className="btn btn-primary px-16 py-5 text-xl font-bold shadow-2xl shadow-blue-500/25 disabled:opacity-50 disabled:grayscale"
                    >
                        {isThinking ? 'Processing Score...' : 'Submit Final Answers'}
                    </button>
                    <p className="mt-6 text-sm text-slate-500 max-w-md mx-auto italic">
                        By clicking submit, your score and browser telemetry will be sent to the recruitment department.
                    </p>
                </div>
            </div>
        </div>
    );
}

export default function AntiCheatAssessment() {
    return (
        <Suspense fallback={<div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 text-white">Loading...</div>}>
            <AssessmentContent />
        </Suspense>
    );
}
