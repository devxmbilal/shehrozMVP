import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import User from '../src/models/User';
import Company from '../src/models/Company';

dotenv.config();

const createAdmin = async () => {
    try {
        const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/sahros';
        await mongoose.connect(mongoURI);
        console.log('✅ Connected to MongoDB');

        const email = 'admin@sahros.com';
        const password = 'admin123';
        const name = 'Super Admin';
        const companyName = 'SAHROS HQ';

        // 1. Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            console.log('⚠️ Admin user already exists:', email);
            process.exit(0);
        }

        // 2. Create Company
        const company = await Company.create({
            name: companyName,
            primaryColor: '#3B82F6',
            secondaryColor: '#1E3A8A'
        });
        console.log('✅ Company created:', company.name);

        // 3. Hash Password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // 4. Create User
        const user = await User.create({
            email,
            password: hashedPassword,
            name,
            role: 'SUPER_ADMIN',
            company: company._id,
            isActive: true
        });

        console.log('🎉 Admin user created successfully!');
        console.log('-----------------------------------');
        console.log('Email:', email);
        console.log('Password:', password);
        console.log('Company:', companyName);
        console.log('-----------------------------------');

    } catch (error) {
        console.error('❌ Error creating admin:', error);
    } finally {
        await mongoose.connection.close();
        process.exit(0);
    }
};

createAdmin();
