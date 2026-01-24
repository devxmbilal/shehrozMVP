import mongoose, { Schema, Document, Types } from 'mongoose';

export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'HR' | 'USER';

export interface IUser extends Document {
    email: string;
    password: string;
    name: string;
    role: UserRole;
    company: Types.ObjectId;
    createdBy?: Types.ObjectId;
    isActive: boolean;
    assessmentStatus?: 'PENDING' | 'QUALIFIED' | 'FAILED';
    assessmentScore?: number;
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
            required: [true, 'Company is required'],
        },
        createdBy: {
            type: Schema.Types.ObjectId,
            ref: 'User',
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        assessmentStatus: {
            type: String,
            enum: ['PENDING', 'QUALIFIED', 'FAILED'],
            default: 'PENDING',
        },
        assessmentScore: {
            type: Number,
            default: 0,
        },
    },
    {
        timestamps: true,
    }
);

// Index for faster queries
userSchema.index({ email: 1 });
userSchema.index({ company: 1 });
userSchema.index({ role: 1 });

export default mongoose.model<IUser>('User', userSchema);

