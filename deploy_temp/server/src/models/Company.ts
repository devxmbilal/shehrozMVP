import mongoose, { Schema, Document } from 'mongoose';

export type SubscriptionPlan = 'FREE_TRIAL' | 'STARTER' | 'PRO' | 'ENTERPRISE';
export type SubscriptionType = 'MONTHLY' | 'YEARLY' | 'ONE_TIME';

export interface ICompany extends Document {
    name: string;
    email: string;
    phone?: string;
    logo?: string;
    primaryColor: string;
    secondaryColor: string;

    // Subscription Fields
    subscriptionPlan: SubscriptionPlan;
    subscriptionType: SubscriptionType;
    subscriptionStartDate: Date;
    subscriptionEndDate: Date;
    isActive: boolean;

    // Feature Limits based on plan
    maxJobs: number;
    maxRecruiters: number;
    maxCandidatesPerMonth: number;

    // Billing (for future Stripe integration)
    stripeCustomerId?: string;
    lastPaymentDate?: Date;
    lastPaymentAmount?: number;

    // Stats
    currentJobCount: number;
    currentRecruiterCount: number;
    currentMonthCandidates: number;

    createdAt: Date;
    updatedAt: Date;
}

// Plan limits configuration
export const PLAN_LIMITS = {
    FREE_TRIAL: { maxJobs: 2, maxRecruiters: 1, maxCandidatesPerMonth: 10, durationDays: 14 },
    STARTER: { maxJobs: 5, maxRecruiters: 3, maxCandidatesPerMonth: 50, durationDays: 30 },
    PRO: { maxJobs: 25, maxRecruiters: 10, maxCandidatesPerMonth: 200, durationDays: 30 },
    ENTERPRISE: { maxJobs: -1, maxRecruiters: -1, maxCandidatesPerMonth: -1, durationDays: 365 }, // -1 = unlimited
};

const companySchema = new Schema<ICompany>(
    {
        name: {
            type: String,
            required: [true, 'Company name is required'],
            trim: true,
        },
        email: {
            type: String,
            required: [true, 'Company email is required'],
            unique: true,
            lowercase: true,
            trim: true,
        },
        phone: {
            type: String,
            trim: true,
        },
        logo: {
            type: String,
        },
        primaryColor: {
            type: String,
            default: '#3B82F6',
        },
        secondaryColor: {
            type: String,
            default: '#1E3A8A',
        },

        // Subscription
        subscriptionPlan: {
            type: String,
            enum: ['FREE_TRIAL', 'STARTER', 'PRO', 'ENTERPRISE'],
            default: 'FREE_TRIAL',
        },
        subscriptionType: {
            type: String,
            enum: ['MONTHLY', 'YEARLY', 'ONE_TIME'],
            default: 'MONTHLY',
        },
        subscriptionStartDate: {
            type: Date,
            default: Date.now,
        },
        subscriptionEndDate: {
            type: Date,
            default: () => new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days trial
        },
        isActive: {
            type: Boolean,
            default: true,
        },

        // Feature Limits
        maxJobs: {
            type: Number,
            default: PLAN_LIMITS.FREE_TRIAL.maxJobs,
        },
        maxRecruiters: {
            type: Number,
            default: PLAN_LIMITS.FREE_TRIAL.maxRecruiters,
        },
        maxCandidatesPerMonth: {
            type: Number,
            default: PLAN_LIMITS.FREE_TRIAL.maxCandidatesPerMonth,
        },

        // Billing
        stripeCustomerId: String,
        lastPaymentDate: Date,
        lastPaymentAmount: Number,

        // Current Usage Stats
        currentJobCount: {
            type: Number,
            default: 0,
        },
        currentRecruiterCount: {
            type: Number,
            default: 0,
        },
        currentMonthCandidates: {
            type: Number,
            default: 0,
        },
    },
    {
        timestamps: true,
    }
);

// Index for faster queries
companySchema.index({ email: 1 });
companySchema.index({ subscriptionPlan: 1 });
companySchema.index({ isActive: 1 });

// Method to check if subscription is valid
companySchema.methods.isSubscriptionValid = function (): boolean {
    return this.isActive && new Date() < this.subscriptionEndDate;
};

// Method to update plan limits
companySchema.methods.updatePlanLimits = function (plan: SubscriptionPlan): void {
    const limits = PLAN_LIMITS[plan];
    this.subscriptionPlan = plan;
    this.maxJobs = limits.maxJobs;
    this.maxRecruiters = limits.maxRecruiters;
    this.maxCandidatesPerMonth = limits.maxCandidatesPerMonth;
};

export default mongoose.model<ICompany>('Company', companySchema);
