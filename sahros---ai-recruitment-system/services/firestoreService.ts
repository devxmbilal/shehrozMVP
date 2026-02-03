// services/firestoreService.ts
import { db } from '../firebase';
import { collection, doc, addDoc, updateDoc, getDoc, Timestamp } from 'firebase/firestore';
import type { JobRecord, Candidate, InterviewQuestionData, CategorizedQuestions, HiringStatus, InterviewData } from '../types';

// Helper to sanitize data for Firestore (removing undefined/complex nested objects if needed)
const sanitizeCandidate = (c: Candidate): any => ({
    id: c.id,
    fileName: c.fileName || '',
    cvText: c.cvText || '',
    name: c.name || null,
    email: c.email || null,
    pictureUrl: c.pictureUrl || null,
    result: c.result || null,
    status: c.status || 'pending',
    stage: c.stage || 'screening',
    evaluatedAt: c.evaluatedAt || null,
    error: c.error || null,
    interviewStatus: c.interviewStatus || null,
    automatedInterview: c.automatedInterview || null,
    automatedInterviewResult: c.automatedInterviewResult || null,
    focusLostCount: c.focusLostCount || 0,
    interviewData: c.interviewData || null,
    hiringStatus: c.hiringStatus || null
});

// --- JOB FUNCTIONS ---

export const createJob = async (uid: string, jobData: Omit<JobRecord, 'id' | 'createdAt' | 'candidates'>): Promise<string> => {
    const jobsCollectionRef = collection(db, 'users', uid, 'jobs');
    const fullJobData = {
        ...jobData,
        createdAt: Timestamp.now(),
        candidates: [],
    };
    const docRef = await addDoc(jobsCollectionRef, fullJobData);
    return docRef.id;
};

export const updateJobDescription = async (uid: string, jobId: string, jobDescription: string): Promise<void> => {
    const jobRef = doc(db, 'users', uid, 'jobs', jobId);
    await updateDoc(jobRef, { jobDescription });
};


// --- CANDIDATE FUNCTIONS ---

export const addCandidates = async (uid: string, jobId: string, newCandidates: Candidate[]): Promise<void> => {
    const jobRef = doc(db, 'users', uid, 'jobs', jobId);
    const jobDoc = await getDoc(jobRef);
    if (!jobDoc.exists()) throw new Error("Job not found");

    const existingCandidates = (jobDoc.data() as JobRecord).candidates || [];
    const sanitizedNew = newCandidates.map(sanitizeCandidate);

    await updateDoc(jobRef, {
        candidates: [...existingCandidates, ...sanitizedNew]
    });
};

export const updateCandidate = async (uid: string, jobId: string, candidateId: string, updates: Partial<Candidate>): Promise<void> => {
    const jobRef = doc(db, 'users', uid, 'jobs', jobId);
    const jobDoc = await getDoc(jobRef);
    if (!jobDoc.exists()) throw new Error("Job not found");

    const jobData = jobDoc.data() as JobRecord;
    const candidates = jobData.candidates || [];
    
    const updatedCandidates = candidates.map(c => 
        c.id === candidateId ? { ...c, ...updates } : c
    ).map(sanitizeCandidate);

    await updateDoc(jobRef, { candidates: updatedCandidates });
};

export const deleteCandidate = async (uid: string, jobId: string, candidateId: string): Promise<void> => {
    const jobRef = doc(db, 'users', uid, 'jobs', jobId);
    const jobDoc = await getDoc(jobRef);
    if (!jobDoc.exists()) throw new Error("Job not found");

    const candidates = (jobDoc.data() as JobRecord).candidates || [];
    const updatedCandidates = candidates.filter(c => c.id !== candidateId).map(sanitizeCandidate);

    await updateDoc(jobRef, { candidates: updatedCandidates });
};

export const updateCandidatesStage = async (uid: string, jobId: string, candidateIds: string[], stage: Candidate['stage']): Promise<void> => {
    const jobRef = doc(db, 'users', uid, 'jobs', jobId);
    const jobDoc = await getDoc(jobRef);
    if (!jobDoc.exists()) throw new Error("Job not found");

    const jobData = jobDoc.data() as JobRecord;
    const candidates = jobData.candidates || [];

    const updatedCandidates = candidates.map(c => {
        if (candidateIds.includes(c.id)) {
            const baseUpdate: Partial<Candidate> = { stage };
            if (stage === 'automated_interview') baseUpdate.interviewStatus = 'pending_generation';
            if (stage === 'manual_interview' && !c.interviewData && c.result) {
               const q = c.result.questions;
               baseUpdate.interviewData = {
                   technical: q.technical.map(question => ({ question })),
                   functional: q.functional.map(question => ({ question })),
                   behavioural: q.behavioural.map(question => ({ question })),
                   leadership: q.leadership.map(question => ({ question })),
               };
            }
            return { ...c, ...baseUpdate };
        }
        return c;
    }).map(sanitizeCandidate);

    await updateDoc(jobRef, { candidates: updatedCandidates });
};


// --- INTERVIEW FUNCTIONS ---

export const updateInterviewData = async (uid: string, jobId: string, candidateId: string, category: string, questionIndex: number, updates: Partial<InterviewQuestionData>): Promise<void> => {
    const jobRef = doc(db, 'users', uid, 'jobs', jobId);
    const jobDoc = await getDoc(jobRef);
    if (!jobDoc.exists()) throw new Error("Job not found");

    const jobData = jobDoc.data() as JobRecord;
    const candidates = jobData.candidates || [];

    const updatedCandidates = candidates.map(c => {
        if (c.id === candidateId && c.interviewData) {
            // Fix: Added cast to keyof InterviewData to resolve missing name error
            const catKey = category as keyof InterviewData;
            const updatedCategory = [...c.interviewData[catKey]];
            updatedCategory[questionIndex] = { ...updatedCategory[questionIndex], ...updates };
            return { ...c, interviewData: { ...c.interviewData, [catKey]: updatedCategory } };
        }
        return c;
    }).map(sanitizeCandidate);
    
    await updateDoc(jobRef, { candidates: updatedCandidates });
};

export const updateQuestion = async (uid: string, jobId: string, candidateId: string, category: string, questionIndex: number, newQuestion: string): Promise<void> => {
    const jobRef = doc(db, 'users', uid, 'jobs', jobId);
    const jobDoc = await getDoc(jobRef);
    if (!jobDoc.exists()) throw new Error("Job not found");

    const candidates = (jobDoc.data() as JobRecord).candidates || [];
    
    const updatedCandidates = candidates.map(c => {
        if (c.id === candidateId && c.interviewData) {
            // Fix: Added cast to keyof InterviewData to resolve missing name error
            const catKey = category as keyof InterviewData;
            const updatedCategory = [...c.interviewData[catKey]];
            updatedCategory[questionIndex] = { ...updatedCategory[questionIndex], question: newQuestion, pointers: '' };
            return { ...c, interviewData: { ...c.interviewData, [catKey]: updatedCategory } };
        }
        return c;
    }).map(sanitizeCandidate);

    await updateDoc(jobRef, { candidates: updatedCandidates });
};

export const setHiringStatus = async (uid: string, jobId: string, candidateId: string, status: HiringStatus): Promise<void> => {
    const jobRef = doc(db, 'users', uid, 'jobs', jobId);
    const jobDoc = await getDoc(jobRef);
    if (!jobDoc.exists()) throw new Error("Job not found");

    const candidates = (jobDoc.data() as JobRecord).candidates || [];
    const updatedCandidates = candidates.map(c => 
        c.id === candidateId ? { ...c, hiringStatus: c.hiringStatus === status ? null : status } : c
    ).map(sanitizeCandidate);

    await updateDoc(jobRef, { candidates: updatedCandidates });
};