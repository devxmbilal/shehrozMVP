import mongoose, { Document, Schema, Types } from 'mongoose';

// Assessment configuration per job
export interface IAssessmentConfig extends Document {
    job: Types.ObjectId;
    round1PassPercentage: number;
    round2PassPercentage: number;
    round1QuestionCount: number;
    round2QuestionCount: number;
    round1TimeLimit: number; // in minutes
    round2TimeLimit: number; // in minutes
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const assessmentConfigSchema = new Schema<IAssessmentConfig>(
    {
        job: {
            type: Schema.Types.ObjectId,
            ref: 'Job',
            required: true,
            unique: true,
        },
        round1PassPercentage: {
            type: Number,
            default: 60,
            min: 0,
            max: 100,
        },
        round2PassPercentage: {
            type: Number,
            default: 70,
            min: 0,
            max: 100,
        },
        round1QuestionCount: {
            type: Number,
            default: 10,
            min: 5,
            max: 50,
        },
        round2QuestionCount: {
            type: Number,
            default: 10,
            min: 5,
            max: 50,
        },
        round1TimeLimit: {
            type: Number,
            default: 15, // 15 minutes
        },
        round2TimeLimit: {
            type: Number,
            default: 30, // 30 minutes
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    { timestamps: true }
);

export const AssessmentConfig = mongoose.model<IAssessmentConfig>('AssessmentConfig', assessmentConfigSchema);
