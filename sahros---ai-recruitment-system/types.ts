// types.ts

export type UserProfile = {
  fullName: string;
  companyName: string;
  role: string;
};

export type SkillMatch = {
  skill: string;
  proficiency: 'Expert' | 'Proficient' | 'Familiar' | 'Mentioned';
};

export type CategorizedQuestions = {
  technical: string[];
  functional: string[];
  behavioural: string[];
  leadership: string[];
};

export type DimensionScore = {
    score: number; // 0-100
    justification: string;
};

export type EvaluationResult = {
  name: string;
  email: string | null;
  score: number; 
  executiveSummary: string;
  
  dimensionScores: {
      technicalFit: DimensionScore;
      experienceQuality: DimensionScore;
      culturalFit: DimensionScore;
  };
  
  crossFunctionalAnalysis: {
      isPivot: boolean;
      transferableSkills: string[];
      analysis: string;
  };

  structuredAnalysis: {
    experienceRelevance: string; 
    technicalSkillsMatch: SkillMatch[];
    achievementsAndImpact: string;
    softSkills: string[];
    potentialRedFlags: string[];
  };
  questions: CategorizedQuestions;
};

export type DISCQuestion = {
  question: string;
  options: {
    text: string;
    trait: 'D' | 'I' | 'S' | 'C';
  }[];
};

export type PsychometricQuestion = {
  question: string;
  options: { text: string }[];
};

export type CriticalThinkingQuestion = {
  question: string;
  options: { text: string }[]; 
};

export type AutomatedInterview = {
  discQuestions: DISCQuestion[];
  psychometricQuestions: PsychometricQuestion[];
  criticalThinkingQuestions: CriticalThinkingQuestion[];
};

export type DISCProfile = {
  dominance: number;
  influence: number;
  steadiness: number;
  conscientiousness: number;
  summary: string;
};

export type CognitiveAnalysis = {
  logicalReasoning: number;
  decisionMaking: number;
  integrity: number;
  adaptability: number;
};

export type AutomatedInterviewResult = {
  overallScore: number;
  discProfile: DISCProfile;
  cognitiveAnalysis: CognitiveAnalysis;
  criticalThinkingAnalysis: string;
  summary: string;
};

export type InterviewQuestionData = {
  question: string;
  score?: number;
  notes?: string;
  pointers?: string;
  isCustom?: boolean;
};

export type InterviewData = {
  technical: InterviewQuestionData[];
  functional: InterviewQuestionData[];
  behavioural: InterviewQuestionData[];
  leadership: InterviewQuestionData[];
};

export type HiringStatus = 'selected' | 'shortlisted' | 'not selected';

export type Candidate = {
  id: string;
  fileName: string;
  cvText: string;
  name?: string;
  email?: string;
  pictureUrl?: string;
  result: EvaluationResult | null;
  status: 'parsing' | 'pending' | 'evaluating' | 'completed' | 'error';
  stage: 'screening' | 'automated_interview' | 'manual_interview';
  evaluatedAt?: Date | string;
  error?: string;
  interviewStatus?: 'pending_generation' | 'pending_invite' | 'invited' | 'in_progress' | 'completed';
  automatedInterview?: AutomatedInterview;
  automatedInterviewResult?: AutomatedInterviewResult;
  focusLostCount?: number;
  interviewData?: InterviewData;
  hiringStatus?: HiringStatus;
};

export type JobRecord = {
  id: string;
  jobId?: string;
  roleTitle: string;
  jobDescription: string;
  createdAt: Date | string;
  candidates: Candidate[];
  industry: string;
  seniority: string;
  orgStructure: string;
  orgSize: string;
  usageType: string;
  region: string;
  employmentType: string;
};

export type ReportData = ({
  type: 'summary';
  allJobs: JobRecord[];
} | {
  type: 'detailed';
  job: JobRecord;
}) & {
  generatedAt: Date;
};

export type AppState = {
  jobs: JobRecord[];
  activeJobId: string | null;
};

export type AppAction =
  | { type: 'ADD_JOB'; payload: { job: JobRecord } }
  | { type: 'UPDATE_JOB_JD'; payload: { jobId: string; jobDescription: string } }
  | { type: 'SET_ACTIVE_JOB_ID'; payload: { jobId: string } }
  | { type: 'ADD_CANDIDATES'; payload: { jobId: string; candidates: Candidate[] } }
  | { type: 'UPDATE_CANDIDATE'; payload: { jobId: string; candidateId: string; updates: Partial<Candidate> } }
  | { type: 'DELETE_CANDIDATE'; payload: { jobId: string; candidateId: string } }
  | { type: 'UPDATE_CANDIDATES_STAGE'; payload: { jobId: string; candidateIds: string[]; stage: Candidate['stage'] } }
  | { type: 'UPDATE_INTERVIEW_DATA'; payload: { jobId: string; candidateId: string; category: keyof CategorizedQuestions; questionIndex: number; updates: Partial<InterviewQuestionData> } }
  | { type: 'UPDATE_QUESTION'; payload: { jobId: string; candidateId: string; category: keyof CategorizedQuestions; questionIndex: number; newQuestion: string } }
  | { type: 'ADD_CUSTOM_QUESTION'; payload: { jobId: string; candidateId: string; category: keyof CategorizedQuestions; question: string } }
  | { type: 'SET_HIRING_STATUS'; payload: { jobId: string; candidateId: string; status: HiringStatus } }
  | { type: 'SET_STATE_FROM_STORAGE', payload: AppState };