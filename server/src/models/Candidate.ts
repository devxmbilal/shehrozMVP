import mongoose, { Schema, Document, Types } from 'mongoose';

export type CandidateStage =
    | 'SOURCING'
    | 'SCREENING'
    | 'AI_INTERVIEW'
    | 'MANUAL_INTERVIEW'
    | 'SELECTED'
    | 'REJECTED';

export type CandidateSource = 'linkedin' | 'email' | 'manual' | 'referral' | 'job-board';

export interface IAIAnalysis {
    experienceMatch?: string; // Legacy
    skillsGap?: string; // Legacy
    achievements?: string[]; // Legacy
    softSkills?: string; // Legacy
    education?: string; // Legacy

    // Rich Evaluation (Sync from SAHROS)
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
    analyzedAt?: Date;
}

export interface ISuggestedQuestions {
    technical?: string[];
    behavioral?: string[];
    leadership?: string[];
    functional?: string[];
}

// Application history entry
export interface IApplicationHistory {
    job: Types.ObjectId;
    jobTitle: string;
    appliedAt: Date;
    status: 'APPLIED' | 'IN_REVIEW' | 'SHORTLISTED' | 'REJECTED' | 'HIRED';
    matchScore?: number;
    notes?: string;
}

// HR Note entry
export interface IHRNote {
    content: string;
    addedBy: Types.ObjectId;
    addedByName: string;
    createdAt: Date;
}

export interface ICandidate extends Document {
    name: string;
    email: string;
    phone?: string;
    cvUrl: string;
    cvText: string;
    source: CandidateSource;
    compatibilityScore?: number;
    executiveSummary?: string;
    aiAnalysis?: IAIAnalysis;
    redFlags?: string[];
    suggestedQuestions?: ISuggestedQuestions;
    assessmentScore?: number;
    assessmentResults?: any;
    stage: CandidateStage;
    job: Types.ObjectId;
    company: Types.ObjectId;

    // New Talent Management Fields
    inTalentPool: boolean;
    talentPoolAddedAt?: Date;
    tags: string[];
    hrNotes: IHRNote[];
    applicationHistory: IApplicationHistory[];

    // Skills extracted from CV
    skills: string[];
    experienceYears?: number;
    currentTitle?: string;
    location?: string;
    linkedinUrl?: string;

    // Outreach tracking
    lastContactedAt?: Date;
    contactAttempts: number;

    createdAt: Date;
    updatedAt: Date;
}

const candidateSchema = new Schema<ICandidate>(
    {
        name: {
            type: String,
            required: [true, 'Candidate name is required'],
            trim: true,
        },
        email: {
            type: String,
            required: [true, 'Email is required'],
            lowercase: true,
            trim: true,
        },
        phone: {
            type: String,
            trim: true,
        },
        cvUrl: {
            type: String,
            required: [true, 'CV URL is required'],
        },
        cvText: {
            type: String,
            required: [true, 'CV text content is required'],
        },
        source: {
            type: String,
            enum: ['linkedin', 'email', 'manual', 'referral', 'job-board'],
            required: true,
        },
        compatibilityScore: {
            type: Number,
            min: 0,
            max: 100,
        },
        assessmentScore: {
            type: Number,
            min: 0,
            max: 100,
        },
        assessmentResults: {
            type: Schema.Types.Mixed,
        },
        executiveSummary: {
            type: String,
        },
        aiAnalysis: {
            experienceMatch: String,
            skillsGap: String,
            achievements: [String],
            softSkills: String,
            education: String,

            // Rich Evaluation
            dimensionScores: {
                technicalFit: { score: Number, justification: String },
                experienceQuality: { score: Number, justification: String },
                culturalFit: { score: Number, justification: String },
            },
            crossFunctionalAnalysis: {
                isPivot: Boolean,
                transferableSkills: [String],
                analysis: String,
            },
            structuredAnalysis: {
                experienceRelevance: String,
                technicalSkillsMatch: [{
                    skill: String,
                    proficiency: String
                }],
                achievementsAndImpact: String,
                softSkills: [String],
                potentialRedFlags: [String],
            },

            // CV Match Analysis
            matchScore: { type: Number, min: 0, max: 100 },
            skillsMatched: [String],
            skillsMissing: [String],
            aiSummary: String,
            strengths: [String],
            concerns: [String],
            recommendation: {
                type: String,
                enum: ['EXCELLENT', 'GOOD', 'FAIR', 'LOW']
            },
            analyzedAt: Date,
        },
        redFlags: [String],
        suggestedQuestions: {
            technical: [String],
            behavioral: [String],
            leadership: [String],
            functional: [String],
        },
        stage: {
            type: String,
            enum: ['SOURCING', 'SCREENING', 'AI_INTERVIEW', 'MANUAL_INTERVIEW', 'SELECTED', 'REJECTED'],
            default: 'SOURCING',
        },
        job: {
            type: Schema.Types.ObjectId,
            ref: 'Job',
            required: true,
        },
        company: {
            type: Schema.Types.ObjectId,
            ref: 'Company',
        },

        // Talent Pool
        inTalentPool: {
            type: Boolean,
            default: false,
        },
        talentPoolAddedAt: {
            type: Date,
        },

        // Tags for categorization
        tags: [{
            type: String,
            trim: true,
        }],

        // HR Notes
        hrNotes: [{
            content: { type: String, required: true },
            addedBy: { type: Schema.Types.ObjectId, ref: 'User' },
            addedByName: String,
            createdAt: { type: Date, default: Date.now },
        }],

        // Application History
        applicationHistory: [{
            job: { type: Schema.Types.ObjectId, ref: 'Job' },
            jobTitle: String,
            appliedAt: { type: Date, default: Date.now },
            status: {
                type: String,
                enum: ['APPLIED', 'IN_REVIEW', 'SHORTLISTED', 'REJECTED', 'HIRED'],
                default: 'APPLIED',
            },
            matchScore: Number,
            notes: String,
        }],

        // Additional profile info
        skills: [String],
        experienceYears: Number,
        currentTitle: String,
        location: String,
        linkedinUrl: String,

        // Outreach tracking
        lastContactedAt: Date,
        contactAttempts: {
            type: Number,
            default: 0,
        },
    },
    {
        timestamps: true,
    }
);

// Indexes
candidateSchema.index({ job: 1, stage: 1 });
candidateSchema.index({ email: 1, job: 1 });
candidateSchema.index({ compatibilityScore: -1 });
candidateSchema.index({ company: 1, inTalentPool: 1 });
candidateSchema.index({ tags: 1 });
candidateSchema.index({ 'applicationHistory.job': 1 });

export default mongoose.model<ICandidate>('Candidate', candidateSchema);
