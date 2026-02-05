import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IEmailConfig extends Document {
    company: Types.ObjectId;

    // Gmail Settings
    email: string;
    appPassword: string; // Encrypted
    imapHost: string;
    imapPort: number;

    // Processing Settings
    isActive: boolean;
    pollingInterval: number; // minutes
    autoAddThreshold: number; // score threshold for auto-adding candidates (0-100)
    targetJobId?: Types.ObjectId; // Legacy: Restrict to specific job
    targetJobIds?: Types.ObjectId[]; // New: Restrict to multiple jobs


    // Stats
    lastProcessedAt?: Date;
    totalProcessed: number;
    totalCandidatesAdded: number;

    createdAt: Date;
    updatedAt: Date;
}

const emailConfigSchema = new Schema<IEmailConfig>(
    {
        company: {
            type: Schema.Types.ObjectId,
            ref: 'Company',
            required: true,
            unique: true,
        },
        email: {
            type: String,
            required: [true, 'Email is required'],
            trim: true,
            lowercase: true,
        },
        appPassword: {
            type: String,
            required: [true, 'App password is required'],
        },
        imapHost: {
            type: String,
            default: 'imap.gmail.com',
        },
        imapPort: {
            type: Number,
            default: 993,
        },
        isActive: {
            type: Boolean,
            default: false,
        },
        pollingInterval: {
            type: Number,
            default: 5, // 5 minutes
            min: 1,
            max: 60,
        },
        autoAddThreshold: {
            type: Number,
            default: 70,
            min: 0,
            max: 100,
        },
        targetJobId: {
            type: Schema.Types.ObjectId,
            ref: 'Job',
            default: null
        },
        targetJobIds: [{
            type: Schema.Types.ObjectId,
            ref: 'Job'
        }],

        lastProcessedAt: Date,
        totalProcessed: {
            type: Number,
            default: 0,
        },
        totalCandidatesAdded: {
            type: Number,
            default: 0,
        },
    },
    {
        timestamps: true,
    }
);

export default mongoose.model<IEmailConfig>('EmailConfig', emailConfigSchema);
