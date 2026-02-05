import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AuthRequest, authMiddleware, candidateOnly } from '../middleware/auth';
import { User, Job, Candidate, Interview, Company } from '../models';

const router = Router();

const getMonthRange = (date = new Date()) => {
    const start = new Date(date.getFullYear(), date.getMonth(), 1);
    const end = new Date(date.getFullYear(), date.getMonth() + 1, 1);
    return { start, end };
};

const ensureApplicationLimit = async (companyId: string, res: Response): Promise<boolean> => {
    try {
        const company = await Company.findById(companyId);
        if (!company) {
            res.status(404).json({ error: 'Company not found' });
            return false;
        }

        if (company.maxCandidatesPerMonth === -1) return true;

        const { start, end } = getMonthRange();
        const applicationCount = await Candidate.countDocuments({
            company: companyId,
            createdAt: { $gte: start, $lt: end },
        });

        if (applicationCount >= company.maxCandidatesPerMonth) {
            res.status(403).json({
                error: 'Candidate application limit reached for your plan',
                limit: company.maxCandidatesPerMonth,
                used: applicationCount,
            });
            return false;
        }

        return true;
    } catch (error) {
        console.error('Application limit check error:', error);
        res.status(500).json({ error: 'Failed to validate plan limits' });
        return false;
    }
};

// ==================== PUBLIC ROUTES (No Auth) ====================

// POST /api/candidate/register - Candidate self-registration
router.post('/register', async (req, res: Response): Promise<void> => {
    try {
        const { name, email, password, phone } = req.body;

        // Check if user exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            res.status(400).json({ error: 'Email already registered' });
            return;
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user with role CANDIDATE (candidate track)
        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            phone,
            role: 'CANDIDATE',
        });

        // Generate token
        const token = jwt.sign(
            { userId: user._id },
            process.env.JWT_SECRET!,
            { expiresIn: '30d' }
        );

        res.status(201).json({
            message: 'Registration successful',
            token,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// POST /api/candidate/login - Candidate login
router.post('/login', async (req, res: Response): Promise<void> => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email, role: 'CANDIDATE' });

        if (!user) {
            res.status(401).json({ error: 'Invalid email or password' });
            return;
        }

        if (!user.isActive) {
            res.status(401).json({ error: 'Account is deactivated' });
            return;
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            res.status(401).json({ error: 'Invalid email or password' });
            return;
        }

        // Update last login
        user.lastLoginAt = new Date();
        await user.save();

        // Generate token
        const token = jwt.sign(
            { userId: user._id },
            process.env.JWT_SECRET!,
            { expiresIn: '30d' }
        );

        res.json({
            message: 'Login successful',
            token,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                phone: user.phone,
                avatar: user.avatar,
            },
        });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// ==================== PROTECTED ROUTES (Candidate Auth) ====================

// GET /api/candidate/profile - Get candidate profile
router.get('/profile', authMiddleware, candidateOnly, async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const user = await User.findById(req.user!._id)
            .select('-password')
            .populate('appliedJobs', 'title company');

        res.json({ user });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// PUT /api/candidate/profile - Update candidate profile
router.put('/profile', authMiddleware, candidateOnly, async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { name, phone, linkedinUrl, resumeUrl } = req.body;

        const user = await User.findByIdAndUpdate(
            req.user!._id,
            { name, phone, linkedinUrl, resumeUrl },
            { new: true }
        ).select('-password');

        res.json({ message: 'Profile updated', user });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// GET /api/candidate/jobs - List available jobs (public job board)
router.get('/jobs', async (req, res: Response): Promise<void> => {
    try {
        const { industry, seniority, search, page = 1, limit = 20 } = req.query;

        const query: any = { status: 'ACTIVE' };

        if (industry) query.industry = industry;
        if (seniority) query.seniority = seniority;

        if (search) {
            query.$or = [
                { title: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } },
            ];
        }

        const skip = (Number(page) - 1) * Number(limit);

        const [jobs, total] = await Promise.all([
            Job.find(query)
                .populate('company', 'name logo')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(Number(limit))
                .select('title description industry seniority location salaryRange company createdAt'),
            Job.countDocuments(query),
        ]);

        res.json({
            jobs,
            pagination: {
                page: Number(page),
                limit: Number(limit),
                total,
                pages: Math.ceil(total / Number(limit)),
            },
        });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// GET /api/candidate/jobs/:id - Get job details
router.get('/jobs/:id', async (req, res: Response): Promise<void> => {
    try {
        const job = await Job.findById(req.params.id)
            .populate('company', 'name logo primaryColor');

        if (!job) {
            res.status(404).json({ error: 'Job not found' });
            return;
        }

        res.json({ job });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// POST /api/candidate/jobs/:id/apply - Apply for a job
router.post('/jobs/:id/apply', authMiddleware, candidateOnly, async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { resumeUrl, coverLetter } = req.body;
        const jobId = req.params.id;
        const userId = req.user!._id;

        // Check if job exists and is active
        const job = await Job.findById(jobId);
        if (!job) {
            res.status(404).json({ error: 'Job not found' });
            return;
        }
        if (job.status !== 'ACTIVE') {
            res.status(400).json({ error: 'This job is no longer accepting applications' });
            return;
        }

        // Check if already applied
        const existingApplication = await Candidate.findOne({
            job: jobId,
            email: req.user!.email,
        });
        if (existingApplication) {
            res.status(400).json({ error: 'You have already applied for this job' });
            return;
        }

        // Enforce monthly application limit
        const canApply = await ensureApplicationLimit(job.company.toString(), res);
        if (!canApply) return;

        // Create candidate record (application)
        const candidate = await Candidate.create({
            name: req.user!.name,
            email: req.user!.email,
            phone: req.user!.phone,
            job: jobId,
            company: job.company,
            stage: 'SOURCING',
            source: 'job-board', // Candidate applied via portal
            cvUrl: resumeUrl || req.user!.resumeUrl || 'No CV provided',
            cvText: coverLetter || '',
            appliedBy: userId,
        });

        // Update user's applied jobs
        await User.findByIdAndUpdate(userId, {
            $addToSet: { appliedJobs: jobId },
        });

        // Update company candidate count
        await Company.findByIdAndUpdate(job.company, {
            $inc: { currentMonthCandidates: 1 },
        });

        res.status(201).json({
            message: 'Application submitted successfully',
            application: candidate,
        });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// GET /api/candidate/applications - Get my applications
router.get('/applications', authMiddleware, candidateOnly, async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const applications = await Candidate.find({ email: req.user!.email })
            .populate('job', 'title description')
            .populate('company', 'name logo')
            .sort({ createdAt: -1 });

        res.json({ applications });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// GET /api/candidate/applications/:id - Get application details
router.get('/applications/:id', authMiddleware, candidateOnly, async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const application = await Candidate.findOne({
            _id: req.params.id,
            email: req.user!.email,
        })
            .populate('job')
            .populate('company', 'name logo primaryColor');

        if (!application) {
            res.status(404).json({ error: 'Application not found' });
            return;
        }

        // Get interview if any
        const interview = await Interview.findOne({ candidate: application._id });

        res.json({
            application,
            interview,
        });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// GET /api/candidate/interviews - Get my interviews
router.get('/interviews', authMiddleware, candidateOnly, async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        // First get all my candidate records
        const myCandidateRecords = await Candidate.find({ email: req.user!.email });
        const candidateIds = myCandidateRecords.map(c => c._id);

        // Then find interviews for these
        const interviews = await Interview.find({ candidate: { $in: candidateIds } })
            .populate({
                path: 'candidate',
                populate: { path: 'job', select: 'title' },
            })
            .populate('company', 'name logo')
            .sort({ scheduledAt: -1 });

        res.json({ interviews });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// GET /api/candidate/assessments - Get pending assessments
router.get('/assessments', authMiddleware, candidateOnly, async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        // Import Assessment model
        const Assessment = require('../models').Assessment;

        // Find candidate records for this user
        const myCandidateRecords = await Candidate.find({ email: req.user!.email });
        const candidateIds = myCandidateRecords.map(c => c._id);

        // Find assessments for these candidates
        const assessments = await Assessment.find({
            candidate: { $in: candidateIds },
            status: { $in: ['ROUND1_IN_PROGRESS', 'ROUND1_COMPLETE', 'ROUND2_IN_PROGRESS'] }
        })
            .populate({
                path: 'candidate',
                populate: { path: 'job', select: 'title description' }
            })
            .populate('job', 'title')
            .sort({ createdAt: -1 });

        res.json({ assessments });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// GET /api/candidate/assessments/:id - Get assessment details for taking test
router.get('/assessments/:id', authMiddleware, candidateOnly, async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const Assessment = require('../models').Assessment;

        const assessment = await Assessment.findById(req.params.id)
            .populate({
                path: 'candidate',
                populate: { path: 'job', select: 'title description' }
            })
            .populate('job', 'title');

        if (!assessment) {
            res.status(404).json({ error: 'Assessment not found' });
            return;
        }

        // Verify this assessment belongs to the current user
        const candidate = await Candidate.findById(assessment.candidate);
        if (!candidate || candidate.email !== req.user!.email) {
            res.status(403).json({ error: 'Not authorized to view this assessment' });
            return;
        }

        // Return assessment with questions (hide correct answers from client)
        const round1Questions = assessment.round1.questions.map((q: any) => ({
            question: q.question,
            options: q.options,
            difficulty: q.difficulty,
            // Don't send correctAnswer to client!
        }));

        const round2Questions = assessment.round2?.questions?.map((q: any) => ({
            question: q.question,
            options: q.options,
            difficulty: q.difficulty,
        })) || [];

        res.json({
            assessment: {
                _id: assessment._id,
                status: assessment.status,
                round1: {
                    questions: round1Questions,
                    score: assessment.round1.score,
                    percentage: assessment.round1.percentage,
                    passed: assessment.round1.passed,
                    attempts: assessment.round1.attempts,
                    completedAt: assessment.round1.completedAt,
                    expiresAt: assessment.round1.expiresAt,
                },
                round2: assessment.round2?.questions?.length > 0 ? {
                    questions: round2Questions,
                    score: assessment.round2.score,
                    percentage: assessment.round2.percentage,
                    passed: assessment.round2.passed,
                    completedAt: assessment.round2.completedAt,
                } : null,
                job: assessment.job,
                candidate: {
                    name: candidate.name,
                    job: assessment.candidate?.job,
                }
            }
        });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// POST /api/candidate/assessments/:id/round1/submit - Submit Round 1 answers
router.post('/assessments/:id/round1/submit', authMiddleware, candidateOnly, async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const Assessment = require('../models').Assessment;
        const AssessmentConfig = require('../models').AssessmentConfig;

        const assessment = await Assessment.findById(req.params.id);
        if (!assessment) {
            res.status(404).json({ error: 'Assessment not found' });
            return;
        }

        // Verify ownership
        const candidate = await Candidate.findById(assessment.candidate);
        if (!candidate || candidate.email !== req.user!.email) {
            res.status(403).json({ error: 'Not authorized' });
            return;
        }

        if (assessment.round1.completedAt) {
            res.status(400).json({ error: 'Round 1 already completed' });
            return;
        }

        // Calculate score
        const { answers } = req.body;
        let score = 0;
        const questions = assessment.round1.questions;
        const totalQuestions = questions.length;

        questions.forEach((q: any, index: number) => {
            if (answers[index.toString()] === q.correctAnswer) {
                score++;
            }
        });

        const percentage = Math.round((score / totalQuestions) * 100);

        // Get pass percentage
        const config = await AssessmentConfig.findOne({ job: assessment.job });
        const passPercentage = config?.round1PassPercentage || 60;
        const passed = percentage >= passPercentage;

        // Update assessment
        assessment.round1.answers = new Map(Object.entries(answers));
        assessment.round1.score = score;
        assessment.round1.percentage = percentage;
        assessment.round1.passed = passed;
        assessment.round1.completedAt = new Date();
        assessment.round1.totalQuestions = totalQuestions;
        assessment.status = passed ? 'ROUND1_COMPLETE' : 'ROUND1_FAILED';

        await assessment.save();

        res.json({
            message: passed ? '✅ Round 1 Passed!' : '❌ Round 1 Failed',
            result: {
                score,
                totalQuestions,
                percentage,
                passed,
                passPercentage,
            }
        });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// POST /api/candidate/assessments/:id/round2/submit - Submit Round 2 answers
router.post('/assessments/:id/round2/submit', authMiddleware, candidateOnly, async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const Assessment = require('../models').Assessment;
        const AssessmentConfig = require('../models').AssessmentConfig;

        const assessment = await Assessment.findById(req.params.id);
        if (!assessment) {
            res.status(404).json({ error: 'Assessment not found' });
            return;
        }

        // Verify ownership
        const candidate = await Candidate.findById(assessment.candidate);
        if (!candidate || candidate.email !== req.user!.email) {
            res.status(403).json({ error: 'Not authorized' });
            return;
        }

        if (assessment.round2?.completedAt) {
            res.status(400).json({ error: 'Round 2 already completed' });
            return;
        }

        if (!assessment.round2?.questions?.length) {
            res.status(400).json({ error: 'Round 2 not started yet' });
            return;
        }

        // Calculate score
        const { answers } = req.body;
        let score = 0;
        const questions = assessment.round2.questions;
        const totalQuestions = questions.length;

        questions.forEach((q: any, index: number) => {
            if (answers[index.toString()] === q.correctAnswer) {
                score++;
            }
        });

        const percentage = Math.round((score / totalQuestions) * 100);

        // Get pass percentage
        const config = await AssessmentConfig.findOne({ job: assessment.job });
        const passPercentage = config?.round2PassPercentage || 70;
        const passed = percentage >= passPercentage;

        // Update assessment
        assessment.round2.answers = new Map(Object.entries(answers));
        assessment.round2.score = score;
        assessment.round2.percentage = percentage;
        assessment.round2.passed = passed;
        assessment.round2.completedAt = new Date();
        assessment.round2.totalQuestions = totalQuestions;
        assessment.status = passed ? 'ROUND2_COMPLETE' : 'ROUND2_FAILED';

        await assessment.save();

        res.json({
            message: passed ? '✅ Round 2 Passed!' : '❌ Round 2 Failed',
            result: {
                score,
                totalQuestions,
                percentage,
                passed,
                passPercentage,
            }
        });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
