import mongoose, { Schema, Document, Types } from 'mongoose';

export type ActivityAction =
    | 'LOGIN' | 'LOGOUT'
    | 'CREATE_JOB' | 'UPDATE_JOB' | 'DELETE_JOB'
    | 'UPLOAD_CV' | 'ANALYZE_CV' | 'UPDATE_CANDIDATE_STAGE'
    | 'CREATE_INTERVIEW' | 'COMPLETE_INTERVIEW'
    | 'CREATE_USER' | 'UPDATE_USER' | 'DELETE_USER'
    | 'UPDATE_SETTINGS'
    | 'UPDATE_ASSESSMENT_CONFIG' | 'START_ASSESSMENT' | 'OVERRIDE_ASSESSMENT' | 'HIRE_CANDIDATE' | 'REJECT_CANDIDATE'
    | 'DELETE_CANDIDATE' | 'DOWNLOAD_CV';

export interface IActivityLog extends Document {
    user: Types.ObjectId;
    action: ActivityAction;
    entity: string;
    entityId?: Types.ObjectId;
    details?: string;
    metadata?: Record<string, unknown>;
    company: Types.ObjectId;
    createdAt: Date;
}

const activityLogSchema = new Schema<IActivityLog>(
    {
        user: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        action: {
            type: String,
            enum: [
                'LOGIN', 'LOGOUT',
                'CREATE_JOB', 'UPDATE_JOB', 'DELETE_JOB',
                'UPLOAD_CV', 'ANALYZE_CV', 'UPDATE_CANDIDATE_STAGE',
                'CREATE_INTERVIEW', 'COMPLETE_INTERVIEW',
                'CREATE_USER', 'UPDATE_USER', 'DELETE_USER',
                'UPDATE_SETTINGS',
                'UPDATE_ASSESSMENT_CONFIG', 'START_ASSESSMENT', 'OVERRIDE_ASSESSMENT', 'HIRE_CANDIDATE', 'REJECT_CANDIDATE',
                'DELETE_CANDIDATE', 'DOWNLOAD_CV'
            ],
            required: true,
        },
        entity: {
            type: String,
            required: true,
        },
        entityId: {
            type: Schema.Types.ObjectId,
        },
        details: {
            type: String,
        },
        metadata: {
            type: Schema.Types.Mixed,
        },
        company: {
            type: Schema.Types.ObjectId,
            ref: 'Company',
            required: true,
        },
    },
    {
        timestamps: { createdAt: true, updatedAt: false },
    }
);

// Indexes for efficient querying
activityLogSchema.index({ company: 1, createdAt: -1 });
activityLogSchema.index({ user: 1, createdAt: -1 });
activityLogSchema.index({ action: 1 });

export default mongoose.model<IActivityLog>('ActivityLog', activityLogSchema);

