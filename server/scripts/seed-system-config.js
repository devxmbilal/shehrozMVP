// Script to seed/update SystemConfig with subscription plans on server
const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/sahros';

const subscriptionPlans = [
    { name: 'Free Trial', key: 'FREE_TRIAL', price: 0, maxJobs: 2, maxRecruiters: 1, maxCandidatesPerMonth: 10, durationDays: 14, isActive: true },
    { name: 'Starter', key: 'STARTER', price: 49, maxJobs: 5, maxRecruiters: 3, maxCandidatesPerMonth: 50, durationDays: 30, isActive: true },
    { name: 'Pro', key: 'PRO', price: 149, maxJobs: 25, maxRecruiters: 10, maxCandidatesPerMonth: 200, durationDays: 30, isActive: true },
    { name: 'Enterprise', key: 'ENTERPRISE', price: 499, maxJobs: -1, maxRecruiters: -1, maxCandidatesPerMonth: -1, durationDays: 365, isActive: true }
];

const aiProviders = [
    { provider: 'gemini', name: 'Google Gemini', apiKey: '', model: 'gemini-2.0-flash', priority: 1, isActive: false },
    { provider: 'openai', name: 'OpenAI GPT', apiKey: '', model: 'gpt-4o', priority: 2, isActive: false }
];

async function seedSystemConfig() {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('Connected to MongoDB');

        const db = mongoose.connection.db;

        // Check if systemconfigs exists
        const existing = await db.collection('systemconfigs').findOne({ key: 'main' });

        if (existing) {
            // Update existing - add plans if missing
            if (!existing.subscriptionPlans || existing.subscriptionPlans.length === 0) {
                await db.collection('systemconfigs').updateOne(
                    { key: 'main' },
                    {
                        $set: {
                            subscriptionPlans: subscriptionPlans,
                            aiProviders: aiProviders,
                            platformName: 'SAHROS',
                            supportEmail: 'support@sahros.com',
                            defaultTrialDays: 14
                        }
                    }
                );
                console.log('✅ Updated SystemConfig with subscription plans');
            } else {
                console.log('✅ SystemConfig already has subscription plans');
            }
        } else {
            // Create new
            await db.collection('systemconfigs').insertOne({
                key: 'main',
                platformName: 'SAHROS',
                supportEmail: 'support@sahros.com',
                defaultTrialDays: 14,
                subscriptionPlans: subscriptionPlans,
                aiProviders: aiProviders,
                createdAt: new Date(),
                updatedAt: new Date()
            });
            console.log('✅ Created new SystemConfig with subscription plans');
        }

        // Verify
        const config = await db.collection('systemconfigs').findOne({ key: 'main' });
        console.log('\n📋 Current SystemConfig:');
        console.log('  - Plans:', config.subscriptionPlans?.length || 0);
        console.log('  - AI Providers:', config.aiProviders?.length || 0);

    } catch (error) {
        console.error('❌ Error:', error);
    } finally {
        await mongoose.disconnect();
        console.log('\nDisconnected from MongoDB');
    }
}

seedSystemConfig();
