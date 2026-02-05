const mongoose = require('mongoose');

mongoose.connect('mongodb://localhost:27017/sahros').then(async () => {
    const db = mongoose.connection.db;

    console.log('=== Checking systemconfigs collection ===');
    const config = await db.collection('systemconfigs').findOne({ key: 'main' });

    if (config) {
        console.log('Found config with key: main');
        console.log('subscriptionPlans count:', config.subscriptionPlans?.length || 0);
        console.log('Plans:', JSON.stringify(config.subscriptionPlans, null, 2));
    } else {
        console.log('No config found with key: main');

        // List all documents
        const all = await db.collection('systemconfigs').find({}).toArray();
        console.log('All documents:', all.length);
        all.forEach((doc, i) => {
            console.log(`Doc ${i}:`, doc.key, 'plans:', doc.subscriptionPlans?.length);
        });
    }

    process.exit(0);
}).catch(err => {
    console.error('Error:', err);
    process.exit(1);
});
