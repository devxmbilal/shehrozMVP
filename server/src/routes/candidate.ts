import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AuthRequest, authMiddleware, candidateOnly } from '../middleware/auth';
import { User, Job, Candidate, Interview, Company } from '../models';

const router = Router();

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

        // Create candidate user (no company association initially)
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
        // Find candidate records in SCREENING stage (pending assessment)
        const pendingAssessments = await Candidate.find({
            email: req.user!.email,
            stage: 'SCREENING',
            assessmentScore: { $exists: false },
        })
            .populate('job', 'title description')
            .populate('company', 'name logo');

        res.json({ assessments: pendingAssessments });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
