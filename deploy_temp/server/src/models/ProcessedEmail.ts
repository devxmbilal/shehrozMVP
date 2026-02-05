import mongoose, { Schema, Document, Types } from 'mongoose';

export type ProcessingStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'SKIPPED';

export interface IExtractedCandidate {
    name?: string;
    email?: string;
    phone?: string;
    skills?: string[];
    experience?: string;
    education?: string;
    summary?: string;
}

export interface IProcessedEmail extends Document {
    company: Types.ObjectId;

    // Email Info
    messageId: string;
    from: string;
    subject: string;
    receivedAt: Date;

    // Attachment Info
    attachmentName?: string;
    attachmentType?: string;
    cvText?: string;

    // AI Analysis Results
    extractedCandidate?: IExtractedCandidate;
    matchedJob?: Types.ObjectId;
    matchedJobTitle?: string;
    compatibilityScore?: number;
    aiAnalysis?: string;

    // Processing Status
    status: ProcessingStatus;
    errorMessage?: string;

    // Result
    candidateCreated?: Types.ObjectId;
    processedAt?: Date;

    createdAt: Date;
    updatedAt: Date;
}

const processedEmailSchema = new Schema<IProcessedEmail>(
    {
        company: {
            type: Schema.Types.ObjectId,
            ref: 'Company',
            required: true,
            index: true,
        },
        messageId: {
            type: String,
            required: true,
            unique: true,
        },
        from: {
            type: String,
            required: true,
        },
        subject: {
            type: String,
            default: '',
        },
        receivedAt: {
            type: Date,
            default: Date.now,
        },
        attachmentName: String,
        attachmentType: String,
        cvText: String,
        extractedCandidate: {
            name: String,
            email: String,
            phone: String,
            skills: [String],
            experience: String,
            education: String,
            summary: String,
        },
        matchedJob: {
            type: Schema.Types.ObjectId,
            ref: 'Job',
        },
        matchedJobTitle: String,
        compatibilityScore: {
            type: Number,
            min: 0,
            max: 100,
        },
        aiAnalysis: String,
        status: {
            type: String,
            enum: ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'SKIPPED'],
            default: 'PENDING',
        },
        errorMessage: String,
        candidateCreated: {
            type: Schema.Types.ObjectId,
            ref: 'Candidate',
        },
        processedAt: Date,
    },
    {
        timestamps: true,
    }
);

// Indexes
processedEmailSchema.index({ company: 1, status: 1 });
processedEmailSchema.index({ company: 1, createdAt: -1 });

export default mongoose.model<IProcessedEmail>('ProcessedEmail', processedEmailSchema);
