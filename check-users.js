const mongoose = require('mongoose');

mongoose.connect('mongodb://localhost:27017/sahros').then(async () => {
    const UserSchema = new mongoose.Schema({
        name: String,
        email: String,
        password: String,
        role: String,
        isActive: Boolean
    }, { collection: 'users' });

    const User = mongoose.model('User', UserSchema);
    const users = await User.find({});
    console.log('=== ALL USERS ===');
    users.forEach(u => {
        console.log(`Email: ${u.email}, Role: ${u.role}, Name: ${u.name}`);
    });

    await mongoose.disconnect();
}).catch(e => {
    console.error('Error:', e.message);
});
