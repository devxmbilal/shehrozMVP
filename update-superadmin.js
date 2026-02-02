const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

mongoose.connect('mongodb://localhost:27017/sahros').then(async () => {
    const User = mongoose.connection.collection('users');
    const hashedPassword = await bcrypt.hash('admin123', 10);

    const result = await User.updateOne(
        { email: 'superadmin@demo.com' },
        { $set: { password: hashedPassword } }
    );

    if (result.matchedCount > 0) {
        console.log('✅ Password updated for superadmin@demo.com');
        console.log('New Password: admin123');
    } else {
        console.log('User not found, creating new super admin...');
        const Company = mongoose.connection.collection('companies');
        let company = await Company.findOne({ name: 'SAHROS Platform' });
        if (!company) {
            const res = await Company.insertOne({
                name: 'SAHROS Platform',
                email: 'platform@sahros.com',
                subscriptionPlan: 'ENTERPRISE'
            });
            company = { _id: res.insertedId };
        }

        await User.insertOne({
            name: 'Super Admin',
            email: 'superadmin@demo.com',
            password: hashedPassword,
            role: 'SUPER_ADMIN',
            company: company._id,
            isActive: true
        });
        console.log('✅ Super Admin created!');
    }

    process.exit(0);
}).catch(e => { console.log('Error:', e.message); process.exit(1); });
