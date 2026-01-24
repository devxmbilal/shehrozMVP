import ActivityLog, { ActivityAction } from '../models/ActivityLog';
import { Types } from 'mongoose';

interface LogActivityParams {
    userId: Types.ObjectId;
    companyId: Types.ObjectId;
    action: ActivityAction;
    entity: string;
    entityId?: Types.ObjectId;
    details?: string;
    metadata?: Record<string, unknown>;
}

export async function logActivity(params: LogActivityParams): Promise<void> {
    try {
        await ActivityLog.create({
            user: params.userId,
            company: params.companyId,
            action: params.action,
            entity: params.entity,
            entityId: params.entityId,
            details: params.details,
            metadata: params.metadata,
        });
    } catch (error) {
        // Don't throw - logging should not break main flow
        console.error('Failed to log activity:', error);
    }
}

// Convenience functions for common actions
export const logJobCreated = (userId: Types.ObjectId, companyId: Types.ObjectId, jobId: Types.ObjectId, jobTitle: string) =>
    logActivity({ userId, companyId, action: 'CREATE_JOB', entity: 'Job', entityId: jobId, details: jobTitle });

export const logJobUpdated = (userId: Types.ObjectId, companyId: Types.ObjectId, jobId: Types.ObjectId, jobTitle: string) =>
    logActivity({ userId, companyId, action: 'UPDATE_JOB', entity: 'Job', entityId: jobId, details: jobTitle });

export const logCVUploaded = (userId: Types.ObjectId, companyId: Types.ObjectId, candidateId: Types.ObjectId, candidateName: string) =>
    logActivity({ userId, companyId, action: 'UPLOAD_CV', entity: 'Candidate', entityId: candidateId, details: candidateName });

export const logCVAnalyzed = (userId: Types.ObjectId, companyId: Types.ObjectId, candidateId: Types.ObjectId, candidateName: string) =>
    logActivity({ userId, companyId, action: 'ANALYZE_CV', entity: 'Candidate', entityId: candidateId, details: candidateName });

export const logInterviewCreated = (userId: Types.ObjectId, companyId: Types.ObjectId, interviewId: Types.ObjectId, candidateName: string) =>
    logActivity({ userId, companyId, action: 'CREATE_INTERVIEW', entity: 'Interview', entityId: interviewId, details: candidateName });

export const logInterviewCompleted = (userId: Types.ObjectId, companyId: Types.ObjectId, interviewId: Types.ObjectId, candidateName: string) =>
    logActivity({ userId, companyId, action: 'COMPLETE_INTERVIEW', entity: 'Interview', entityId: interviewId, details: candidateName });

export const logUserCreated = (userId: Types.ObjectId, companyId: Types.ObjectId, newUserId: Types.ObjectId, userName: string) =>
    logActivity({ userId, companyId, action: 'CREATE_USER', entity: 'User', entityId: newUserId, details: userName });

export const logUserUpdated = (userId: Types.ObjectId, companyId: Types.ObjectId, targetUserId: Types.ObjectId, userName: string) =>
    logActivity({ userId, companyId, action: 'UPDATE_USER', entity: 'User', entityId: targetUserId, details: userName });

export const logLogin = (userId: Types.ObjectId, companyId: Types.ObjectId) =>
    logActivity({ userId, companyId, action: 'LOGIN', entity: 'Auth', details: 'User logged in' });
