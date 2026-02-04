import mongoose, { Schema, Document, Types } from 'mongoose';

export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'HR' | 'USER';

export interface IUser extends Document {
    email: string;
    password: string;
    name: string;
    role: UserRole;
    company?: Types.ObjectId; // Optional for SUPER_ADMIN, required for others
    createdBy?: Types.ObjectId;
    isActive: boolean;

    // For USER role - application tracking (previously CANDIDATE)
    appliedJobs?: Types.ObjectId[];
    assessmentStatus?: 'PENDING' | 'QUALIFIED' | 'FAILED';
    assessmentScore?: number;

    // Profile fields (especially for candidates/users)
    phone?: string;
    avatar?: string;
    resumeUrl?: string;
    linkedinUrl?: string;

    // Timestamps
    lastLoginAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

const userSchema = new Schema<IUser>(
    {
        email: {
            type: String,
            required: [true, 'Email is required'],
            unique: true,
            lowercase: true,
            trim: true,
        },
        password: {
            type: String,
            required: [true, 'Password is required'],
            minlength: [6, 'Password must be at least 6 characters'],
        },
        name: {
            type: String,
            required: [true, 'Name is required'],
            trim: true,
        },
        role: {
            type: String,
            enum: ['SUPER_ADMIN', 'ADMIN', 'HR', 'USER'],
            default: 'USER',
        },
        company: {
            type: Schema.Types.ObjectId,
            ref: 'Company',
            // Not required for SUPER_ADMIN
        },
        createdBy: {
            type: Schema.Types.ObjectId,
            ref: 'User',
        },
        isActive: {
            type: Boolean,
            default: true,
        },

        // USER specific (previously CANDIDATE)
        appliedJobs: [{
            type: Schema.Types.ObjectId,
            ref: 'Job',
        }],
        assessmentStatus: {
            type: String,
            enum: ['PENDING', 'QUALIFIED', 'FAILED'],
            default: 'PENDING',
        },
        assessmentScore: {
            type: Number,
            default: 0,
        },

        // Profile
        phone: String,
        avatar: String,
        resumeUrl: String,
        linkedinUrl: String,

        // Activity
        lastLoginAt: Date,
    },
    {
        timestamps: true,
    }
);

// Index for faster queries
userSchema.index({ company: 1 });
userSchema.index({ role: 1 });
// email: unique already creates an index, so removing this duplicate
// userSchema.index({ email: 1 });

// Validation: company required for non-SUPER_ADMIN and non-USER
userSchema.pre('save', function (next) {
    // SUPER_ADMIN and USER don't need a company
    // SUPER_ADMIN is platform-level, USER (candidate track) applies to jobs from any company
    if (this.role !== 'SUPER_ADMIN' && this.role !== 'USER' && !this.company) {
        next(new Error('Company is required for this role'));
    }
    next();
});

export default mongoose.model<IUser>('User', userSchema);
