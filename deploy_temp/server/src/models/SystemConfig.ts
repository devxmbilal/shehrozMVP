import mongoose, { Schema, Document } from 'mongoose';

export interface ISubscriptionPlanConfig {
    name: string;
    key: string;
    price: number;
    maxJobs: number;
    maxRecruiters: number;
    maxCandidatesPerMonth: number;
    durationDays: number;
    isActive: boolean;
}

export interface IAIProviderConfig {
    provider: 'gemini' | 'openai';
    name: string;
    apiKey: string;
    model: string;
    priority: number;
    isActive: boolean;
}

export interface ISystemConfig extends Document {
    key: string;
    platformName: string;
    supportEmail: string;
    defaultTrialDays: number;
    subscriptionPlans: ISubscriptionPlanConfig[];
    aiProviders: IAIProviderConfig[];
    updatedAt: Date;
    updatedBy?: mongoose.Types.ObjectId;
}

const subscriptionPlanSchema = new Schema<ISubscriptionPlanConfig>(
    {
        name: { type: String, required: true },
        key: { type: String, required: true },
        price: { type: Number, required: true, default: 0 },
        maxJobs: { type: Number, required: true, default: 2 },
        maxRecruiters: { type: Number, required: true, default: 1 },
        maxCandidatesPerMonth: { type: Number, required: true, default: 10 },
        durationDays: { type: Number, required: true, default: 30 },
        isActive: { type: Boolean, default: true }
    },
    { _id: false }
);

const aiProviderSchema = new Schema<IAIProviderConfig>(
    {
        provider: { type: String, enum: ['gemini', 'openai'], required: true },
        name: { type: String, required: true },
        apiKey: { type: String, default: '' },
        model: { type: String, default: '' },
        priority: { type: Number, default: 1 },
        isActive: { type: Boolean, default: false }
    },
    { _id: false }
);

const systemConfigSchema = new Schema<ISystemConfig>(
    {
        key: {
            type: String,
            required: true,
            unique: true,
            default: 'main'
        },
        platformName: {
            type: String,
            default: 'SAHROS'
        },
        supportEmail: {
            type: String,
            default: 'support@sahros.com'
        },
        defaultTrialDays: {
            type: Number,
            default: 14
        },
        subscriptionPlans: {
            type: [subscriptionPlanSchema],
            default: [
                { name: 'Free Trial', key: 'FREE_TRIAL', price: 0, maxJobs: 2, maxRecruiters: 1, maxCandidatesPerMonth: 10, durationDays: 14, isActive: true },
                { name: 'Starter', key: 'STARTER', price: 49, maxJobs: 5, maxRecruiters: 3, maxCandidatesPerMonth: 50, durationDays: 30, isActive: true },
                { name: 'Pro', key: 'PRO', price: 149, maxJobs: 25, maxRecruiters: 10, maxCandidatesPerMonth: 200, durationDays: 30, isActive: true },
                { name: 'Enterprise', key: 'ENTERPRISE', price: 499, maxJobs: -1, maxRecruiters: -1, maxCandidatesPerMonth: -1, durationDays: 365, isActive: true }
            ]
        },
        aiProviders: {
            type: [aiProviderSchema],
            default: [
                { provider: 'gemini', name: 'Google Gemini', apiKey: '', model: 'gemini-2.0-flash', priority: 1, isActive: false },
                { provider: 'openai', name: 'OpenAI GPT', apiKey: '', model: 'gpt-4o', priority: 2, isActive: false }
            ]
        },
        updatedBy: {
            type: Schema.Types.ObjectId,
            ref: 'User'
        }
    },
    {
        timestamps: true
    }
);

// Get or create default config
systemConfigSchema.statics.getConfig = async function (): Promise<ISystemConfig> {
    let config = await this.findOne({ key: 'main' });
    if (!config) {
        config = await this.create({ key: 'main' });
    }
    return config;
};

export default mongoose.model<ISystemConfig>('SystemConfig', systemConfigSchema);
