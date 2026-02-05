export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'HR' | 'CANDIDATE';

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
    coverImage?: string;
    notificationEmail?: string;
    employmentType?: string;
    orgSize?: string;
    orgStructure?: string;
    usageType?: string;
    requirements?: {
        education: string[];
        experience: string[];
        skills: string[];
        certifications: string[];
    };
    interviewQuestions?: {
        technical: string[];
        behavioral: string[];
        situational: string[];
        roleSpecific: string[];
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
    source: 'linkedin' | 'email' | 'manual' | 'referral' | 'job-board';
    compatibilityScore?: number;
    executiveSummary?: string;
    aiAnalysis?: {
        experienceMatch?: string;
        skillsGap?: string;
        achievements?: string[];
        softSkills?: string;
        education?: string;

        // Rich Evaluation
        dimensionScores?: {
            technicalFit: { score: number; justification: string };
            experienceQuality: { score: number; justification: string };
            culturalFit: { score: number; justification: string };
        };
        crossFunctionalAnalysis?: {
            isPivot: boolean;
            transferableSkills: string[];
            analysis: string;
        };
        structuredAnalysis?: {
            experienceRelevance: string;
            technicalSkillsMatch: Array<{ skill: string; proficiency: string }>;
            achievementsAndImpact: string;
            softSkills: string[];
            potentialRedFlags: string[];
        };

        // CV Match Analysis
        matchScore?: number;
        skillsMatched?: string[];
        skillsMissing?: string[];
        aiSummary?: string;
        strengths?: string[];
        concerns?: string[];
        recommendation?: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'LOW';
        analyzedAt?: string;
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
    company?: string;

    // Talent Pool
    inTalentPool?: boolean;
    talentPoolAddedAt?: string;

    // Tags & Notes
    tags?: string[];
    hrNotes?: {
        content: string;
        addedBy: string;
        addedByName: string;
        createdAt: string;
    }[];

    // Application History
    applicationHistory?: {
        job: string;
        jobTitle: string;
        appliedAt: string;
        status: 'APPLIED' | 'IN_REVIEW' | 'SHORTLISTED' | 'REJECTED' | 'HIRED';
        matchScore?: number;
        notes?: string;
    }[];

    // Profile
    skills?: string[];
    experienceYears?: number;
    currentTitle?: string;
    location?: string;
    linkedinUrl?: string;

    // Outreach
    lastContactedAt?: string;
    contactAttempts?: number;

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
