
import React from 'react';

interface ScoreSelectorProps {
  score: number | undefined;
  onChange: (score: number) => void;
}

const scores = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];

const getScoreColor = (scoreValue: number, isSelected: boolean) => {
  if (!isSelected) return 'bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200';
  if (scoreValue <= 2) return 'bg-red-500 text-white';
  if (scoreValue <= 3.5) return 'bg-yellow-500 text-white';
  return 'bg-green-500 text-white';
};

export const ScoreSelector: React.FC<ScoreSelectorProps> = ({ score, onChange }) => {
  return (
    <div className="flex flex-wrap gap-2">
      {scores.map(s => (
        <button
          key={s}
          onClick={() => onChange(s)}
          className={`w-10 h-10 rounded-lg font-bold text-sm transition-colors ${getScoreColor(s, score === s)}`}
          aria-pressed={score === s}
        >
          {s.toFixed(1)}
        </button>
      ))}
    </div>
  );
};