import type { Candidate, InterviewQuestionData } from '../types';

/**
 * Calculates the overall manual interview score for a candidate.
 * @param candidate The candidate object.
 * @returns The overall score percentage (0-100).
 */
export const calculateOverallScore = (candidate: Candidate): number => {
    if (!candidate.interviewData) return 0;
    let totalScore = 0;
    let questionCount = 0;
    // FIX: Added type annotation to category to resolve 'unknown' type error from Object.values.
    Object.values(candidate.interviewData).forEach((category: InterviewQuestionData[]) => {
        category.forEach(q => {
            if (q.score !== undefined && q.score !== null) {
                totalScore += q.score;
                questionCount++;
            }
        });
    });
    if (questionCount === 0) return 0;
    // Each question is scored out of 5
    return Math.round((totalScore / (questionCount * 5)) * 100);
};
