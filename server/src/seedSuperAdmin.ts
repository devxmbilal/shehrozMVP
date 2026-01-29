import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { User, Company } from './models';

dotenv.config();

const seedSuperAdmin = async () => {
    try {
        console.log('🚀 Connecting to database...');

        const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/sahros';
        await mongoose.connect(mongoUri);

        console.log('✅ Connected to MongoDB');

        // Check if super admin already exists
        const existingSuperAdmin = await User.findOne({ role: 'SUPER_ADMIN' });

        if (existingSuperAdmin) {
            console.log('⚠️ Super Admin already exists:');
            console.log(`   Email: ${existingSuperAdmin.email}`);
            console.log(`   Name: ${existingSuperAdmin.name}`);
            process.exit(0);
        }

        // Create a "Platform" company for Super Admin (required by schema)
        let platformCompany = await Company.findOne({ name: 'SAHROS Platform' });

        if (!platformCompany) {
            platformCompany = await Company.create({
                name: 'SAHROS Platform',
                email: 'platform@sahros.com',
                subscriptionPlan: 'ENTERPRISE',
                subscriptionType: 'ONE_TIME',
                subscriptionEndDate: new Date('2099-12-31'),
                maxJobs: -1,
                maxRecruiters: -1,
                maxCandidatesPerMonth: -1,
            });
            console.log('✅ Created Platform company');
        }

        // Create Super Admin user
        const hashedPassword = await bcrypt.hash('superadmin123', 10);

        const superAdmin = await User.create({
            name: 'Super Admin',
            email: 'super@sahros.com',
            password: hashedPassword,
            role: 'SUPER_ADMIN',
            company: platformCompany._id,
            isActive: true,
        });

        console.log('');
        console.log('🎉 Super Admin created successfully!');
        console.log('');
        console.log('╔══════════════════════════════════════╗');
        console.log('║       SUPER ADMIN CREDENTIALS        ║');
        console.log('╠══════════════════════════════════════╣');
        console.log('║  Email:    super@sahros.com          ║');
        console.log('║  Password: superadmin123             ║');
        console.log('╚══════════════════════════════════════╝');
        console.log('');
        console.log('⚠️  IMPORTANT: Change this password after first login!');
        console.log('');
        console.log('Access Super Admin Panel: /super-admin');
        console.log('');

        process.exit(0);
    } catch (error) {
        console.error('❌ Error seeding Super Admin:', error);
        process.exit(1);
    }
};

seedSuperAdmin();
