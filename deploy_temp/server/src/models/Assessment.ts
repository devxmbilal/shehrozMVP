import mongoose, { Document, Schema, Types } from 'mongoose';

// MCQ structure
export interface IMCQ {
    question: string;
    options: string[];
    correctAnswer: number; // 0-3 index
    difficulty: 'easy' | 'hard';
}

// Round result structure
export interface IRoundResult {
    questions: IMCQ[];
    answers: Map<string, number>; // questionIndex -> selectedOptionIndex
    score: number;
    totalQuestions: number;
    percentage: number;
    passed: boolean;
    startedAt?: Date;
    completedAt?: Date;
    attempts: number;
    expiresAt?: Date;
}

// Main Assessment interface
export interface IAssessment extends Document {
    candidate: Types.ObjectId;
    job: Types.ObjectId;
    company: Types.ObjectId;

    // Public Assessment Token (for unique link access)
    assessmentToken: string;
    tokenExpiresAt: Date;
    invitationSent: boolean;
    invitationSentAt?: Date;

    // Round 1 - Easy MCQs
    round1: IRoundResult;

    // Round 2 - Hard MCQs
    round2: IRoundResult;

    // Round 3 - Physical Interview
    round3: {
        scheduledAt?: Date;
        conductedBy?: Types.ObjectId;
        conductedByName?: string;
        notes?: string;
        rating?: number; // 1-5
        passed: boolean;
        completedAt?: Date;
    };

    // Admin override options
    overrideRound1: boolean;
    overrideRound1By?: Types.ObjectId;
    overrideRound2: boolean;
    overrideRound2By?: Types.ObjectId;

    // Overall status
    status: 'PENDING' | 'ROUND1_IN_PROGRESS' | 'ROUND1_COMPLETE' | 'ROUND1_FAILED' |
    'ROUND2_IN_PROGRESS' | 'ROUND2_COMPLETE' | 'ROUND2_FAILED' |
    'ROUND3_SCHEDULED' | 'ROUND3_COMPLETE' | 'COMPLETED' | 'REJECTED';

    finalDecision: 'PENDING' | 'HIRED' | 'REJECTED';
    finalDecisionBy?: Types.ObjectId;
    finalDecisionAt?: Date;

    createdAt: Date;
    updatedAt: Date;
}

const mcqSchema = new Schema({
    question: { type: String, required: true },
    options: [{ type: String, required: true }],
    correctAnswer: { type: Number, required: true, min: 0, max: 3 },
    difficulty: { type: String, enum: ['easy', 'hard'], required: true },
}, { _id: false });

const roundResultSchema = new Schema<IRoundResult>({
    questions: [mcqSchema],
    answers: {
        type: Map,
        of: Number,
        default: {},
    },
    score: { type: Number, default: 0 },
    totalQuestions: { type: Number, default: 0 },
    percentage: { type: Number, default: 0 },
    passed: { type: Boolean, default: false },
    startedAt: Date,
    completedAt: Date,
    attempts: { type: Number, default: 0 },
    expiresAt: Date,
}, { _id: false });

const assessmentSchema = new Schema(
    {
        candidate: {
            type: Schema.Types.ObjectId,
            ref: 'Candidate',
            required: true,
        },
        job: {
            type: Schema.Types.ObjectId,
            ref: 'Job',
            required: true,
        },
        company: {
            type: Schema.Types.ObjectId,
            ref: 'Company',
            required: true,
        },

        round1: {
            type: roundResultSchema,
            default: () => ({
                questions: [],
                answers: {},
                score: 0,
                totalQuestions: 0,
                percentage: 0,
                passed: false,
                attempts: 0,
            }),
        },

        round2: {
            type: roundResultSchema,
            default: () => ({
                questions: [],
                answers: {},
                score: 0,
                totalQuestions: 0,
                percentage: 0,
                passed: false,
                attempts: 0,
            }),
        },

        round3: {
            scheduledAt: Date,
            conductedBy: { type: Schema.Types.ObjectId, ref: 'User' },
            conductedByName: String,
            notes: String,
            rating: { type: Number, min: 1, max: 5 },
            passed: { type: Boolean, default: false },
            completedAt: Date,
        },

        overrideRound1: { type: Boolean, default: false },
        overrideRound1By: { type: Schema.Types.ObjectId, ref: 'User' },
        overrideRound2: { type: Boolean, default: false },
        overrideRound2By: { type: Schema.Types.ObjectId, ref: 'User' },

        status: {
            type: String,
            enum: ['PENDING', 'ROUND1_IN_PROGRESS', 'ROUND1_COMPLETE', 'ROUND1_FAILED',
                'ROUND2_IN_PROGRESS', 'ROUND2_COMPLETE', 'ROUND2_FAILED',
                'ROUND3_SCHEDULED', 'ROUND3_COMPLETE', 'COMPLETED', 'REJECTED'],
            default: 'PENDING',
        },

        finalDecision: {
            type: String,
            enum: ['PENDING', 'HIRED', 'REJECTED'],
            default: 'PENDING',
        },
        finalDecisionBy: { type: Schema.Types.ObjectId, ref: 'User' },
        finalDecisionAt: Date,

        // Public Assessment Token
        assessmentToken: { type: String, unique: true, sparse: true },
        tokenExpiresAt: { type: Date },
        invitationSent: { type: Boolean, default: false },
        invitationSentAt: { type: Date },
    },
    { timestamps: true }
);

// Indexes for efficient queries
assessmentSchema.index({ candidate: 1, job: 1 }, { unique: true });
assessmentSchema.index({ company: 1, status: 1 });
assessmentSchema.index({ job: 1, status: 1 });

export const Assessment = mongoose.model<IAssessment>('Assessment', assessmentSchema);
