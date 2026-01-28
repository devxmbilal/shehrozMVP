import { ActivityLog } from '../models';
import { ActivityAction } from '../models/ActivityLog';
import { Types } from 'mongoose';

export const logActivity = async (
    userId: Types.ObjectId | string,
    companyId: Types.ObjectId | string,
    action: ActivityAction,
    entity: string,
    entityId?: Types.ObjectId | string,
    details?: string,
    metadata?: any
) => {
    try {
        await ActivityLog.create({
            user: userId,
            company: companyId,
            action,
            entity,
            entityId,
            details,
            metadata
        });
    } catch (err) {
        console.error('Failed to log activity:', err);
    }
};
