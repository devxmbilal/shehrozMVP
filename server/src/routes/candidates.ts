import { Router, Response } from 'express';
import { body, validationResult, param } from 'express-validator';
import multer from 'multer';
import { Candidate, Job } from '../models';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { analyzeCV } from '../services/gemini/cvAnalyzer';
import { parseDocument } from '../services/parser';

const router = Router();

// Multer config for CV uploads
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type. Only PDF, DOCX, and TXT are allowed.'));
        }
    },
});

router.use(authMiddleware);

// Get candidates (with filtering)
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { jobId, stage, minScore, maxScore } = req.query;

        // Build filter
        const filter: Record<string, unknown> = {};

        if (jobId) {
            // Verify job belongs to company
            const job = await Job.findOne({ _id: jobId, company: req.user?.company });
            if (!job) {
                res.status(404).json({ error: 'Job not found' });
                return;
            }
            filter.job = jobId;
        }

        if (stage) filter.stage = stage;
        if (minScore || maxScore) {
            filter.compatibilityScore = {};
            if (minScore) (filter.compatibilityScore as Record<string, number>).$gte = Number(minScore);
            if (maxScore) (filter.compatibilityScore as Record<string, number>).$lte = Number(maxScore);
        }

        const candidates = await Candidate.find(filter)
            .populate('job', 'title')
            .sort({ compatibilityScore: -1, createdAt: -1 });

        res.json({ candidates });
    } catch (error) {
        console.error('Get candidates error:', error);
        res.status(500).json({ error: 'Failed to fetch candidates' });
    }
});

// Get single candidate
router.get('/:id', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const candidate = await Candidate.findById(req.params.id)
            .populate('job', 'title description');

        if (!candidate) {
            res.status(404).json({ error: 'Candidate not found' });
            return;
        }

        // Verify job belongs to company
        const job = await Job.findOne({ _id: candidate.job, company: req.user?.company });
        if (!job) {
            res.status(404).json({ error: 'Candidate not found' });
            return;
        }

        res.json({ candidate });
    } catch (error) {
        console.error('Get candidate error:', error);
        res.status(500).json({ error: 'Failed to fetch candidate' });
    }
});

// Upload CV and create candidate
router.post(
    '/upload',
    upload.single('cv'),
    [
        body('jobId').isMongoId(),
        body('name').trim().notEmpty(),
        body('email').isEmail().normalizeEmail(),
    ],
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                res.status(400).json({ errors: errors.array() });
                return;
            }

            if (!req.file) {
                res.status(400).json({ error: 'CV file is required' });
                return;
            }

            const { jobId, name, email, phone } = req.body;

            // Verify job belongs to company
            const job = await Job.findOne({ _id: jobId, company: req.user?.company });
            if (!job) {
                res.status(404).json({ error: 'Job not found' });
                return;
            }

            // Parse CV
            const cvText = await parseDocument(req.file.buffer, req.file.mimetype);

            // Create candidate
            const candidate = new Candidate({
                name,
                email,
                phone,
                cvUrl: `uploads/${Date.now()}-${req.file.originalname}`,
                cvText,
                source: 'manual',
                job: jobId,
                stage: 'SOURCING',
            });

            await candidate.save();

            res.status(201).json({ candidate });
        } catch (error) {
            console.error('Upload CV error:', error);
            res.status(500).json({ error: 'Failed to upload CV' });
        }
    }
);

// Analyze candidate CV with AI
router.post('/:id/analyze', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const candidate = await Candidate.findById(req.params.id);
        if (!candidate) {
            res.status(404).json({ error: 'Candidate not found' });
            return;
        }

        // Get job for analysis
        const job = await Job.findOne({ _id: candidate.job, company: req.user?.company });
        if (!job) {
            res.status(404).json({ error: 'Job not found' });
            return;
        }

        // Analyze with Gemini
        const analysis = await analyzeCV(candidate.cvText, job.description);

        // Update candidate with analysis
        candidate.compatibilityScore = analysis.compatibilityScore;
        candidate.executiveSummary = analysis.executiveSummary;
        candidate.aiAnalysis = analysis.aiAnalysis;
        candidate.redFlags = analysis.redFlags;
        candidate.suggestedQuestions = analysis.suggestedQuestions;
        candidate.stage = 'SCREENING';

        await candidate.save();

        res.json({ candidate, analysis });
    } catch (error) {
        console.error('Analyze CV error:', error);
        res.status(500).json({ error: 'Failed to analyze CV' });
    }
});

// Update candidate stage
router.put(
    '/:id/stage',
    [
        param('id').isMongoId(),
        body('stage').isIn(['SOURCING', 'SCREENING', 'AI_INTERVIEW', 'MANUAL_INTERVIEW', 'SELECTED', 'REJECTED']),
    ],
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const candidate = await Candidate.findById(req.params.id);
            if (!candidate) {
                res.status(404).json({ error: 'Candidate not found' });
                return;
            }

            // Verify job belongs to company
            const job = await Job.findOne({ _id: candidate.job, company: req.user?.company });
            if (!job) {
                res.status(404).json({ error: 'Candidate not found' });
                return;
            }

            candidate.stage = req.body.stage;
            await candidate.save();

            res.json({ candidate });
        } catch (error) {
            console.error('Update stage error:', error);
            res.status(500).json({ error: 'Failed to update candidate stage' });
        }
    }
);

// Compare candidates for a job
router.get('/compare/:jobId', param('jobId').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const job = await Job.findOne({ _id: req.params.jobId, company: req.user?.company });
        if (!job) {
            res.status(404).json({ error: 'Job not found' });
            return;
        }

        const candidates = await Candidate.find({
            job: req.params.jobId,
            compatibilityScore: { $exists: true },
        })
            .select('name email compatibilityScore stage executiveSummary')
            .sort({ compatibilityScore: -1 })
            .limit(20);

        res.json({ candidates, job: { title: job.title } });
    } catch (error) {
        console.error('Compare candidates error:', error);
        res.status(500).json({ error: 'Failed to compare candidates' });
    }
});

export default router;
