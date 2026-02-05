import mongoose, { Schema, Document, Types } from 'mongoose';

export type IntegrationType = 'linkedin' | 'gmail' | 'outlook';

export interface IIntegration extends Document {
    type: IntegrationType;
    accessToken: string;
    refreshToken?: string;
    expiresAt?: Date;
    company: Types.ObjectId;
    metadata?: Record<string, unknown>;
    createdAt: Date;
    updatedAt: Date;
}

const integrationSchema = new Schema<IIntegration>(
    {
        type: {
            type: String,
            enum: ['linkedin', 'gmail', 'outlook'],
            required: true,
        },
        accessToken: {
            type: String,
            required: true,
        },
        refreshToken: String,
        expiresAt: Date,
        company: {
            type: Schema.Types.ObjectId,
            ref: 'Company',
            required: true,
        },
        metadata: {
            type: Schema.Types.Mixed,
        },
    },
    {
        timestamps: true,
    }
);

// Indexes
integrationSchema.index({ company: 1, type: 1 }, { unique: true });

export default mongoose.model<IIntegration>('Integration', integrationSchema);
