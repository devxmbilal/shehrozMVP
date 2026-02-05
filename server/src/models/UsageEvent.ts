import mongoose, { Schema, Document } from 'mongoose';

export type UsageEventType = 'CV_ANALYSIS';
export type UsageEventSource = 'direct' | 'candidate' | 'public';

export interface IUsageEvent extends Document {
    company: mongoose.Types.ObjectId;
    type: UsageEventType;
    source: UsageEventSource;
    createdAt: Date;
    updatedAt: Date;
}

const usageEventSchema = new Schema<IUsageEvent>(
    {
        company: {
            type: Schema.Types.ObjectId,
            ref: 'Company',
            required: true,
        },
        type: {
            type: String,
            enum: ['CV_ANALYSIS'],
            required: true,
        },
        source: {
            type: String,
            enum: ['direct', 'candidate', 'public'],
            required: true,
        },
    },
    { timestamps: true }
);

usageEventSchema.index({ company: 1, type: 1, createdAt: 1 });

export default mongoose.model<IUsageEvent>('UsageEvent', usageEventSchema);
