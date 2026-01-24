export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'HR' | 'USER';

export interface User {
    id: string;
    _id?: string;
    email: string;
    name: string;
    role: UserRole;
    company: Company;
    isActive?: boolean;
    createdAt?: string;
}

export interface Company {
    id: string;
    name: string;
    logo?: string;
    primaryColor: string;
    secondaryColor: string;
}

export interface Job {
    _id: string;
    title: string;
    description: string;
    industry: string;
    seniority: string;
    location?: string;
    salaryRange?: string;
    requirements?: {
        education: string[];
        experience: string[];
        skills: string[];
        certifications: string[];
    };
    status: 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'CLOSED';
    company: string;
    createdBy: User;
    createdAt: string;
    updatedAt: string;
}

export interface Candidate {
    _id: string;
    name: string;
    email: string;
    phone?: string;
    cvUrl: string;
    cvText: string;
    source: 'linkedin' | 'email' | 'manual';
    compatibilityScore?: number;
    executiveSummary?: string;
    aiAnalysis?: {
        experienceMatch: string;
        skillsGap: string;
        achievements: string[];
        softSkills: string;
        education: string;
    };
    redFlags?: string[];
    suggestedQuestions?: {
        technical: string[];
        behavioral: string[];
        leadership: string[];
        functional: string[];
    };
    stage: 'SOURCING' | 'SCREENING' | 'AI_INTERVIEW' | 'MANUAL_INTERVIEW' | 'SELECTED' | 'REJECTED';
    job: string | Job;
    createdAt: string;
    updatedAt: string;
}

export interface Interview {
    _id: string;
    candidate: string | Candidate;
    interviewer: string | User;
    questions: {
        question: string;
        answer?: string;
        score?: number;
        notes?: string;
    }[];
    notes?: string;
    overallScore?: number;
    status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
    scheduledAt?: string;
    completedAt?: string;
    createdAt: string;
}

export interface AuthResponse {
    token: string;
    user: User;
}

export interface ApiError {
    error: string;
    message?: string;
}
