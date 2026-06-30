import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import User from '../src/models/User';
import Company from '../src/models/Company';
import Job from '../src/models/Job';
import Candidate from '../src/models/Candidate';
import Interview from '../src/models/Interview';

dotenv.config();

const seedDemoData = async () => {
    try {
        const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/sahros';
        await mongoose.connect(mongoURI);
        console.log('✅ Connected to MongoDB');

        // Clear existing data
        console.log('🗑️  Clearing existing data...');
        await User.deleteMany({});
        await Company.deleteMany({});
        await Job.deleteMany({});
        await Candidate.deleteMany({});
        await Interview.deleteMany({});

        // Create Demo Company
        console.log('🏢 Creating demo company...');
        const company = await Company.create({
            name: 'TechVision Solutions',
            email: 'info@demo.com',
            primaryColor: '#3B82F6',
            secondaryColor: '#1E3A8A'
        });

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const password = await bcrypt.hash('demo123', salt);

        // Create Users with different roles
        console.log('👥 Creating demo users...');
        const superAdmin = await User.create({
            email: 'superadmin@demo.com',
            password,
            name: 'Sarah Mitchell',
            role: 'SUPER_ADMIN',
            company: company._id,
            isActive: true
        });

        const admin = await User.create({
            email: 'admin@demo.com',
            password,
            name: 'James Wilson',
            role: 'ADMIN',
            company: company._id,
            createdBy: superAdmin._id,
            isActive: true
        });

        const hr = await User.create({
            email: 'hr@demo.com',
            password,
            name: 'Emily Chen',
            role: 'HR',
            company: company._id,
            createdBy: admin._id,
            isActive: true
        });

        const candidateUser = await User.create({
            email: 'candidate@demo.com',
            password,
            name: 'Michael Brown',
            role: 'CANDIDATE',
            company: company._id,
            createdBy: admin._id,
            isActive: true
        });

        // Create Jobs
        console.log('💼 Creating demo jobs...');
        const jobs = await Job.create([
            {
                title: 'Senior Full Stack Developer',
                description: `We are looking for an experienced Senior Full Stack Developer to join our engineering team. The ideal candidate will have strong expertise in React, Node.js, and cloud technologies.

**Responsibilities:**
- Design and implement scalable web applications
- Lead technical architecture decisions
- Mentor junior developers
- Collaborate with product and design teams

**Requirements:**
- 5+ years of experience in full-stack development
- Proficiency in React, Node.js, TypeScript
- Experience with cloud platforms (AWS/GCP)
- Strong problem-solving skills`,
                industry: 'Technology',
                seniority: 'Senior',
                location: 'San Francisco, CA (Hybrid)',
                salaryRange: '$150,000 - $200,000',
                requirements: {
                    education: ["Bachelor's in Computer Science or related field"],
                    experience: ['5+ years full-stack development', '2+ years team leadership'],
                    skills: ['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'AWS'],
                    certifications: ['AWS Certified Developer (preferred)']
                },
                status: 'ACTIVE',
                company: company._id,
                createdBy: hr._id
            },
            {
                title: 'Product Manager',
                description: `Join our product team to drive the vision and strategy for our flagship SaaS platform. You'll work closely with engineering, design, and stakeholders to deliver exceptional products.

**Responsibilities:**
- Define product roadmap and priorities
- Gather and analyze customer feedback
- Write detailed product requirements
- Track and report on key metrics

**Requirements:**
- 3+ years of product management experience
- Strong analytical and communication skills
- Experience with agile methodologies`,
                industry: 'Technology',
                seniority: 'Mid-Level',
                location: 'Remote',
                salaryRange: '$120,000 - $160,000',
                requirements: {
                    education: ["Bachelor's degree required, MBA preferred"],
                    experience: ['3+ years product management'],
                    skills: ['Agile', 'Jira', 'Data Analysis', 'User Research'],
                    certifications: []
                },
                status: 'ACTIVE',
                company: company._id,
                createdBy: hr._id
            },
            {
                title: 'UX/UI Designer',
                description: `We're seeking a creative UX/UI Designer to craft beautiful and intuitive user experiences for our web and mobile applications.

**Responsibilities:**
- Create wireframes, prototypes, and high-fidelity designs
- Conduct user research and usability testing
- Maintain and evolve our design system
- Collaborate with developers on implementation`,
                industry: 'Technology',
                seniority: 'Mid-Level',
                location: 'New York, NY',
                salaryRange: '$90,000 - $130,000',
                requirements: {
                    education: ["Bachelor's in Design or related field"],
                    experience: ['3+ years UI/UX design'],
                    skills: ['Figma', 'Adobe XD', 'Prototyping', 'Design Systems'],
                    certifications: []
                },
                status: 'ACTIVE',
                company: company._id,
                createdBy: admin._id
            },
            {
                title: 'DevOps Engineer',
                description: `Looking for a DevOps Engineer to build and maintain our CI/CD pipelines and cloud infrastructure.`,
                industry: 'Technology',
                seniority: 'Senior',
                location: 'Remote',
                salaryRange: '$140,000 - $180,000',
                status: 'DRAFT',
                company: company._id,
                createdBy: hr._id
            }
        ]);

        // Create Candidates
        console.log('👤 Creating demo candidates...');
        const candidates = await Candidate.create([
            {
                name: 'Alex Thompson',
                email: 'alex.thompson@email.com',
                phone: '+1 (555) 123-4567',
                cvUrl: 'uploads/alex-thompson-cv.pdf',
                cvText: 'Experienced full-stack developer with 6 years of experience in React, Node.js, and AWS. Led multiple projects at tech startups.',
                source: 'linkedin',
                compatibilityScore: 92,
                executiveSummary: 'Excellent match for Senior Full Stack Developer role. Strong technical background with leadership experience.',
                aiAnalysis: {
                    experienceMatch: 'Exceeds requirements with 6 years of relevant experience',
                    skillsGap: 'All required skills present. Could improve on Kubernetes.',
                    achievements: ['Led team of 5 developers', 'Reduced deployment time by 60%', 'Built platform serving 1M+ users'],
                    softSkills: 'Strong communication and leadership abilities',
                    education: "Master's in Computer Science from Stanford"
                },
                redFlags: [],
                stage: 'MANUAL_INTERVIEW',
                job: jobs[0]._id
            },
            {
                name: 'Jessica Martinez',
                email: 'jessica.m@email.com',
                phone: '+1 (555) 234-5678',
                cvUrl: 'uploads/jessica-martinez-cv.pdf',
                cvText: '5 years experience as a full-stack developer specializing in TypeScript and cloud technologies.',
                source: 'manual',
                compatibilityScore: 85,
                executiveSummary: 'Strong candidate with solid technical skills. Good cultural fit.',
                stage: 'AI_INTERVIEW',
                job: jobs[0]._id
            },
            {
                name: 'David Kim',
                email: 'david.kim@email.com',
                phone: '+1 (555) 345-6789',
                cvUrl: 'uploads/david-kim-cv.pdf',
                cvText: '4 years of product management experience in B2B SaaS companies.',
                source: 'linkedin',
                compatibilityScore: 78,
                executiveSummary: 'Meets most requirements. Would benefit from more enterprise experience.',
                stage: 'SCREENING',
                job: jobs[1]._id
            },
            {
                name: 'Sophie Anderson',
                email: 'sophie.a@email.com',
                source: 'manual',
                cvUrl: 'uploads/sophie-anderson-cv.pdf',
                cvText: 'Product Manager with 5+ years experience. Previously at Uber and Stripe.',
                compatibilityScore: 95,
                executiveSummary: 'Exceptional candidate with top-tier company experience.',
                stage: 'SELECTED',
                job: jobs[1]._id
            },
            {
                name: 'Ryan Chang',
                email: 'ryan.chang@email.com',
                source: 'email',
                cvUrl: 'uploads/ryan-chang-cv.pdf',
                cvText: 'UI/UX Designer with 4 years of experience in mobile and web design.',
                compatibilityScore: 88,
                executiveSummary: 'Strong portfolio with relevant experience. Great design sensibility.',
                stage: 'AI_INTERVIEW',
                job: jobs[2]._id
            },
            {
                name: 'Lisa Wong',
                email: 'lisa.wong@email.com',
                source: 'manual',
                cvUrl: 'uploads/lisa-wong-cv.pdf',
                cvText: 'Junior developer with 2 years experience. Strong React skills.',
                compatibilityScore: 45,
                executiveSummary: 'Does not meet seniority requirements.',
                redFlags: ['Insufficient experience for senior role'],
                stage: 'REJECTED',
                job: jobs[0]._id
            }
        ]);

        // Create Interviews
        console.log('🎯 Creating demo interviews...');
        await Interview.create([
            {
                candidate: candidates[0]._id,
                interviewer: hr._id,
                company: company._id,
                questions: [
                    { question: 'Describe your experience with React and state management', score: 5, notes: 'Excellent depth of knowledge' },
                    { question: 'How do you approach system design for scalable applications?', score: 4, notes: 'Good architectural thinking' },
                    { question: 'Tell me about a challenging project you led', score: 5, notes: 'Great leadership examples' }
                ],
                notes: 'Strong technical candidate with excellent communication skills.',
                overallScore: 93,
                status: 'COMPLETED',
                completedAt: new Date()
            },
            {
                candidate: candidates[1]._id,
                interviewer: hr._id,
                company: company._id,
                questions: [
                    { question: 'What is your experience with TypeScript?', answer: 'Pending' },
                    { question: 'How do you handle technical debt?', answer: 'Pending' }
                ],
                status: 'SCHEDULED',
                scheduledAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000) // 2 days from now
            },
            {
                candidate: candidates[4]._id,
                interviewer: admin._id,
                company: company._id,
                questions: [
                    { question: 'Walk me through your design process' },
                    { question: 'How do you handle feedback on your designs?' }
                ],
                status: 'IN_PROGRESS'
            }
        ]);

        console.log('\n🎉 Demo data created successfully!');
        console.log('=====================================');
        console.log('\n📧 Demo Login Credentials:');
        console.log('---------------------------');
        console.log('Super Admin: superadmin@demo.com / demo123');
        console.log('Admin:       admin@demo.com / demo123');
        console.log('HR Manager:  hr@demo.com / demo123');
        console.log('Candidate:   candidate@demo.com / demo123');
        console.log('\n📊 Created:');
        console.log(`- 1 Company: ${company.name}`);
        console.log(`- 4 Users (one of each role)`);
        console.log(`- ${jobs.length} Jobs`);
        console.log(`- ${candidates.length} Candidates`);
        console.log(`- 3 Interviews`);
        console.log('=====================================\n');

    } catch (error) {
        console.error('❌ Error seeding demo data:', error);
    } finally {
        await mongoose.connection.close();
        process.exit(0);
    }
};

seedDemoData();
