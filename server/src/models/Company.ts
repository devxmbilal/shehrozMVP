import mongoose, { Schema, Document } from 'mongoose';

export interface ICompany extends Document {
    name: string;
    logo?: string;
    primaryColor: string;
    secondaryColor: string;
    createdAt: Date;
    updatedAt: Date;
}

const companySchema = new Schema<ICompany>(
    {
        name: {
            type: String,
            required: [true, 'Company name is required'],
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
    },
    {
        timestamps: true,
    }
);

export default mongoose.model<ICompany>('Company', companySchema);
