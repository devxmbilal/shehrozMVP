const mongoose = require('mongoose');
mongoose.connect('mongodb://localhost:27017/sahros').then(async () => {
    const db = mongoose.connection.db;
    const plans = [
        { name: 'Free Trial', key: 'FREE_TRIAL', price: 0, maxJobs: 2, maxRecruiters: 1, maxCandidatesPerMonth: 10, durationDays: 14, isActive: true },
        { name: 'Starter', key: 'STARTER', price: 49, maxJobs: 5, maxRecruiters: 3, maxCandidatesPerMonth: 50, durationDays: 30, isActive: true },
        { name: 'Pro', key: 'PRO', price: 149, maxJobs: 25, maxRecruiters: 10, maxCandidatesPerMonth: 200, durationDays: 30, isActive: true },
        { name: 'Enterprise', key: 'ENTERPRISE', price: 499, maxJobs: -1, maxRecruiters: -1, maxCandidatesPerMonth: -1, durationDays: 365, isActive: true }
    ];
    const aiProviders = [
        { provider: 'gemini', name: 'Google Gemini', apiKey: '', model: 'gemini-2.0-flash', priority: 1, isActive: false },
        { provider: 'openai', name: 'OpenAI GPT', apiKey: '', model: 'gpt-4o', priority: 2, isActive: false }
    ];

    // Delete existing and create fresh
    await db.collection('systemconfigs').deleteMany({});
    await db.collection('systemconfigs').insertOne({
        key: 'main',
        platformName: 'SAHROS',
        supportEmail: 'support@sahros.com',
        defaultTrialDays: 14,
        subscriptionPlans: plans,
        aiProviders: aiProviders,
        createdAt: new Date(),
        updatedAt: new Date()
    });

    const result = await db.collection('systemconfigs').findOne({ key: 'main' });
    console.log('Plans count:', result.subscriptionPlans.length);
    console.log('Done!');
    process.exit(0);
}).catch(err => {
    console.error('Error:', err);
    process.exit(1);
});
