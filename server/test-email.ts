
import dotenv from 'dotenv';
import path from 'path';
import { sendAssessmentInvitation } from './src/services/emailService';

// Force load env from server root
dotenv.config({ path: path.resolve(__dirname, '.env') });

async function testEmail() {
    console.log('🧪 Starting email test...');
    console.log('📧 Target: arslanejaz61@gmail.com');

    const result = await sendAssessmentInvitation({
        candidateName: 'Test Abdullah',
        candidateEmail: 'arslanejaz61@gmail.com', // Aapki apni email par test karte hain
        jobTitle: 'Software Engineer',
        companyName: 'SAHROS AI',
        assessmentLink: 'http://52.76.165.218:3000/test/dummy-token',
        expiresIn: '3 days',
        questionCount: 20,
        timeLimit: '25 minutes'
    });

    if (result) {
        console.log('✅ TEST SUCCESS: Email sent successfully!');
    } else {
        console.log('❌ TEST FAILED: Email could not be sent. Check SMTP settings.');
    }
    process.exit(0);
}

testEmail();
