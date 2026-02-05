const mongoose = require('mongoose');

async function checkUser() {
    try {
        await mongoose.connect('mongodb://localhost:27017/sahros');
        const user = await mongoose.connection.db.collection('users').findOne({ email: 'superadmin@demo.com' });

        if (user) {
            console.log('✅ User found!');
            console.log('Email:', user.email);
            console.log('Name:', user.name);
            console.log('Role:', user.role);
            console.log('Has password:', user.password ? 'YES' : 'NO');
        } else {
            console.log('❌ User NOT found');
        }

        const count = await mongoose.connection.db.collection('users').countDocuments();
        console.log('\nTotal users in database:', count);

        await mongoose.connection.close();
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

checkUser();
