import mongoose, { Schema, Document, Types } from 'mongoose';

export type CandidateStage =
    | 'SOURCING'
    | 'SCREENING'
    | 'AI_INTERVIEW'
    | 'MANUAL_INTERVIEW'
    | 'SELECTED'
    | 'REJECTED';

export type CandidateSource = 'linkedin' | 'email' | 'manual';

export interface IAIAnalysis {
    experienceMatch?: string;
    skillsGap?: string;
    achievements?: string[];
    softSkills?: string;
    education?: string;
}

export interface ISuggestedQuestions {
    technical?: string[];
    behavioral?: string[];
    leadership?: string[];
    functional?: string[];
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
            enum: ['linkedin', 'email', 'manual'],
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
    },
    {
        timestamps: true,
    }
);

// Indexes
candidateSchema.index({ job: 1, stage: 1 });
candidateSchema.index({ email: 1, job: 1 });
candidateSchema.index({ compatibilityScore: -1 });

export default mongoose.model<ICandidate>('Candidate', candidateSchema);
