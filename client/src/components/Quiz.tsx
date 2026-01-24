
import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle, Smartphone } from 'lucide-react';

interface Question {
    id: string;
    question: string;
    options: string[];
    category: string;
}

interface QuizProps {
    questions: Question[];
    onSubmit: (answers: Record<string, number>) => void;
    submitting: boolean;
}

export default function Quiz({ questions, onSubmit, submitting }: QuizProps) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [answers, setAnswers] = useState<Record<string, number>>({});

    const currentQuestion = questions[currentIndex];
    const isLastQuestion = currentIndex === questions.length - 1;
    const answeredCount = Object.keys(answers).length;
    const progress = ((currentIndex + 1) / questions.length) * 100;

    const handleOptionSelect = (optionIndex: number) => {
        setAnswers(prev => ({
            ...prev,
            [currentQuestion.id]: optionIndex
        }));
    };

    const handleNext = () => {
        if (!isLastQuestion) {
            setCurrentIndex(prev => prev + 1);
        }
    };

    const handlePrev = () => {
        if (currentIndex > 0) {
            setCurrentIndex(prev => prev - 1);
        }
    };

    const handleSubmit = () => {
        onSubmit(answers);
    };

    return (
        <div className="max-w-3xl mx-auto">
            {/* Progress Header */}
            <div className="mb-8">
                <div className="flex justify-between text-slate-400 text-sm mb-2">
                    <span>Question {currentIndex + 1} of {questions.length}</span>
                    <span>{questions.length - answeredCount} remaining</span>
                </div>
                <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-blue-500 transition-all duration-300"
                        style={{ width: `${progress}%` }}
                    />
                </div>
            </div>

            {/* Question Card */}
            <div className="bg-slate-800 rounded-2xl p-8 border border-slate-700 shadow-xl min-h-[400px] flex flex-col">
                <div className="flex-1">
                    <span className="inline-block px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-xs font-medium mb-4 border border-blue-500/20">
                        {currentQuestion.category}
                    </span>
                    <h2 className="text-2xl font-semibold text-white mb-8">
                        {currentQuestion.question}
                    </h2>

                    <div className="space-y-4">
                        {currentQuestion.options.map((option, idx) => {
                            const isSelected = answers[currentQuestion.id] === idx;
                            return (
                                <button
                                    key={idx}
                                    onClick={() => handleOptionSelect(idx)}
                                    className={`w-full text-left p-4 rounded-xl border transition-all duration-200 flex items-center justify-between group ${isSelected
                                            ? 'bg-blue-600/20 border-blue-500 text-white'
                                            : 'bg-slate-700/30 border-slate-600 text-slate-300 hover:bg-slate-700 hover:border-slate-500'
                                        }`}
                                >
                                    <span className="flex items-center gap-3">
                                        <span className={`w-8 h-8 rounded-full flex items-center justify-center border ${isSelected
                                                ? 'bg-blue-500 border-blue-500 text-white'
                                                : 'border-slate-500 text-slate-400 group-hover:border-slate-400'
                                            }`}>
                                            {String.fromCharCode(65 + idx)}
                                        </span>
                                        {option}
                                    </span>
                                    {isSelected && <CheckCircle className="w-5 h-5 text-blue-400" />}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Navigation */}
                <div className="flex justify-between items-center mt-8 pt-6 border-t border-slate-700/50">
                    <button
                        onClick={handlePrev}
                        disabled={currentIndex === 0}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-slate-400 hover:text-white transition-colors ${currentIndex === 0 ? 'opacity-50 cursor-not-allowed' : ''
                            }`}
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Previous
                    </button>

                    {isLastQuestion ? (
                        <button
                            onClick={handleSubmit}
                            disabled={submitting || answeredCount < questions.length}
                            className={`btn btn-primary px-8 py-2 ${answeredCount < questions.length ? 'opacity-50 cursor-not-allowed' : ''
                                }`}
                        >
                            {submitting ? 'Submitting...' : 'Submit Assessment'}
                        </button>
                    ) : (
                        <button
                            onClick={handleNext}
                            className="btn btn-secondary px-6 py-2 flex items-center gap-2"
                        >
                            Next
                            <ArrowRight className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
