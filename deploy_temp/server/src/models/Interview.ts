import mongoose, { Schema, Document, Types } from 'mongoose';

export type InterviewStatus = 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface IQuestionAnswer {
    question: string;
    answer?: string;
    score?: number;
    notes?: string;
}

export interface IInterview extends Document {
    candidate: Types.ObjectId;
    interviewer: Types.ObjectId;
    company: Types.ObjectId;  // For company isolation
    questions: IQuestionAnswer[];
    notes?: string;
    overallScore?: number;
    status: InterviewStatus;
    scheduledAt?: Date;
    completedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

const interviewSchema = new Schema<IInterview>(
    {
        candidate: {
            type: Schema.Types.ObjectId,
            ref: 'Candidate',
            required: true,
        },
        interviewer: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        company: {
            type: Schema.Types.ObjectId,
            ref: 'Company',
            required: true,
        },
        questions: [
            {
                question: { type: String, required: true },
                answer: String,
                score: { type: Number, min: 1, max: 5 },
                notes: String,
            },
        ],
        notes: String,
        overallScore: {
            type: Number,
            min: 0,
            max: 100,
        },
        status: {
            type: String,
            enum: ['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
            default: 'SCHEDULED',
        },
        scheduledAt: Date,
        completedAt: Date,
    },
    {
        timestamps: true,
    }
);

// Indexes
interviewSchema.index({ candidate: 1 });
interviewSchema.index({ interviewer: 1 });
interviewSchema.index({ company: 1 });  // Company isolation index
interviewSchema.index({ status: 1, scheduledAt: 1 });

export default mongoose.model<IInterview>('Interview', interviewSchema);
