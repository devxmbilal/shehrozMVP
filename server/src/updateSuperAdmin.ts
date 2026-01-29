import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { User } from './models';

dotenv.config();

const updateSuperAdmin = async () => {
    try {
        console.log('🚀 Connecting to database...');

        const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/sahros';
        await mongoose.connect(mongoUri);

        console.log('✅ Connected to MongoDB');

        // Find super admin
        const superAdmin = await User.findOne({ role: 'SUPER_ADMIN' });

        if (!superAdmin) {
            console.log('❌ No Super Admin found. Please run seed:superadmin first.');
            process.exit(1);
        }

        // Update password
        const newPassword = 'superadmin123';
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        superAdmin.password = hashedPassword;
        await superAdmin.save();

        console.log('');
        console.log('🎉 Super Admin password updated!');
        console.log('');
        console.log('╔══════════════════════════════════════╗');
        console.log('║       SUPER ADMIN CREDENTIALS        ║');
        console.log('╠══════════════════════════════════════╣');
        console.log(`║  Email:    ${superAdmin.email.padEnd(24)}║`);
        console.log('║  Password: superadmin123             ║');
        console.log('╚══════════════════════════════════════╝');
        console.log('');
        console.log('Access Super Admin Panel: /super-admin');
        console.log('');

        process.exit(0);
    } catch (error) {
        console.error('❌ Error updating Super Admin:', error);
        process.exit(1);
    }
};

updateSuperAdmin();
