import mongoose, { Schema, Document, Types } from 'mongoose';

export type JobStatus = 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'CLOSED';

export interface IRequirements {
    education?: string[];
    experience?: string[];
    skills?: string[];
    certifications?: string[];
}

export interface IJob extends Document {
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
    requirements?: IRequirements;
    skills?: string[];
    status: JobStatus;
    company: Types.ObjectId;
    createdBy: Types.ObjectId;
    createdAt: Date;
    updatedAt: Date;
}

const jobSchema = new Schema<IJob>(
    {
        title: {
            type: String,
            required: [true, 'Job title is required'],
            trim: true,
        },
        description: {
            type: String,
            required: [true, 'Job description is required'],
        },
        industry: {
            type: String,
            required: [true, 'Industry is required'],
            trim: true,
        },
        seniority: {
            type: String,
            required: [true, 'Seniority level is required'],
            trim: true,
        },
        location: {
            type: String,
            trim: true,
        },
        salaryRange: {
            type: String,
            trim: true,
        },
        coverImage: {
            type: String,
            trim: true,
        },
        notificationEmail: {
            type: String,
            trim: true,
            lowercase: true,
        },
        employmentType: {
            type: String,
            trim: true,
        },
        orgSize: {
            type: String,
            trim: true,
        },
        orgStructure: {
            type: String,
            trim: true,
        },
        usageType: {
            type: String,
            trim: true,
        },
        requirements: {
            education: [String],
            experience: [String],
            skills: [String],
            certifications: [String],
        },
        skills: [String],
        status: {
            type: String,
            enum: ['DRAFT', 'ACTIVE', 'PAUSED', 'CLOSED'],
            default: 'ACTIVE',
        },
        company: {
            type: Schema.Types.ObjectId,
            ref: 'Company',
            required: true,
        },
        createdBy: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

// Indexes
jobSchema.index({ company: 1, status: 1 });
jobSchema.index({ createdBy: 1 });
jobSchema.index({ title: 'text', description: 'text' });

export default mongoose.model<IJob>('Job', jobSchema);
