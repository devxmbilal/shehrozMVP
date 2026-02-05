import { Router, Response, Request } from 'express';
import { param, body } from 'express-validator';
import { Job, Candidate, Company, UsageEvent } from '../models';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { analyzeCVAgainstJob } from '../services/ai/cvAnalyzer';

const router = Router();

// Configure multer for CV uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = path.join(process.cwd(), 'uploads', 'cvs');
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + '-' + file.originalname);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['.pdf', '.doc', '.docx'];
        const ext = path.extname(file.originalname).toLowerCase();
        if (allowedTypes.includes(ext)) {
            cb(null, true);
        } else {
            cb(new Error('Only PDF, DOC, DOCX files are allowed'));
        }
    }
});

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
                error: 'Candidate application limit reached for this plan',
                limit: company.maxCandidatesPerMonth,
                used: applicationCount,
            });
            return false;
        }

        return true;
    } catch (error) {
        console.error('Public application limit check error:', error);
        res.status(500).json({ error: 'Failed to validate plan limits' });
        return false;
    }
};

const canRunCvAnalysis = async (companyId: string): Promise<boolean> => {
    try {
        const company = await Company.findById(companyId);
        if (!company) return false;
        if (company.maxCandidatesPerMonth === -1) return true;

        const { start, end } = getMonthRange();
        const [analyzedCount, directAnalysisCount] = await Promise.all([
            Candidate.countDocuments({
                company: companyId,
                'aiAnalysis.analyzedAt': { $gte: start, $lt: end },
            }),
            UsageEvent.countDocuments({
                company: companyId,
                type: 'CV_ANALYSIS',
                createdAt: { $gte: start, $lt: end },
            }),
        ]);

        return (analyzedCount + directAnalysisCount) < company.maxCandidatesPerMonth;
    } catch (error) {
        console.error('Public CV analysis limit check error:', error);
        return false;
    }
};

// Public JD view - no auth required
router.get('/jobs/:id', param('id').isMongoId(), async (req: Request, res: Response): Promise<void> => {
    try {
        const job = await Job.findById(req.params.id)
            .select('title description industry seniority location salaryRange requirements status company coverImage notificationEmail skills')
            .populate('company', 'name email logo');

        if (!job) {
            res.status(404).json({ error: 'Job not found' });
            return;
        }

        if (job.status !== 'ACTIVE') {
            res.status(404).json({ error: 'Job is not available' });
            return;
        }

        res.json({ job });
    } catch (error) {
        console.error('Public job error:', error);
        res.status(500).json({ error: 'Failed to fetch job' });
    }
});

// Get all active jobs (public listing)
router.get('/jobs', async (req: Request, res: Response): Promise<void> => {
    try {
        const jobs = await Job.find({ status: 'ACTIVE' })
            .select('title description industry seniority location salaryRange status company createdAt')
            .populate('company', 'name logo')
            .sort({ createdAt: -1 })
            .limit(50);

        res.json({ jobs });
    } catch (error) {
        console.error('Public jobs list error:', error);
        res.status(500).json({ error: 'Failed to fetch jobs' });
    }
});

// ============================================
// 🚀 NEW: Smart Job Application with AI Analysis
// ============================================
router.post('/jobs/:id/apply', [
    upload.single('cv'),
    param('id').isMongoId()
], async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { name, email, phone, coverLetter } = req.body;
        const file = req.file;

        // Validation
        if (!name || !email) {
            res.status(400).json({ error: 'Name and email are required' });
            return;
        }

        if (!file) {
            res.status(400).json({ error: 'CV/Resume file is required' });
            return;
        }

        // Get the job
        const job = await Job.findById(id).populate('company', 'name');
        if (!job) {
            res.status(404).json({ error: 'Job not found' });
            return;
        }

        if (job.status !== 'ACTIVE') {
            res.status(400).json({ error: 'This job is no longer accepting applications' });
            return;
        }

        // Check if already applied
        const existingApplication = await Candidate.findOne({ email, job: id });
        if (existingApplication) {
            res.status(400).json({
                error: 'You have already applied for this position',
                applicationId: existingApplication._id
            });
            return;
        }

        // Enforce monthly application limit
        const companyId = (job.company as any)?._id?.toString?.() || job.company.toString();
        const canApply = await ensureApplicationLimit(companyId, res);
        if (!canApply) return;

        // Create candidate
        const cvFilePath = file.path;
        const cvUrl = `/uploads/cvs/${file.filename}`;

        const candidate = new Candidate({
            name: name.trim(),
            email: email.toLowerCase().trim(),
            phone: phone?.trim() || '',
            cvUrl,
            cvText: coverLetter || 'CV uploaded - pending text extraction',
            source: 'job-board',
            job: id,
            company: job.company,
            stage: 'SOURCING',
            applicationHistory: [{
                job: job._id,
                jobTitle: job.title,
                appliedAt: new Date(),
                status: 'APPLIED'
            }]
        });

        await candidate.save();

        // Update company candidate count
        await Company.findByIdAndUpdate(companyId, {
            $inc: { currentMonthCandidates: 1 },
        });

        // Generate application ID
        const applicationId = `SA-${new Date().getFullYear()}-${candidate._id.toString().slice(-6).toUpperCase()}`;

        // 🤖 AI Analysis (async, don't block response) - respect plan limits
        console.log('🤖 Starting AI CV Analysis for:', candidate.name);

        const shouldAnalyze = await canRunCvAnalysis(companyId);

        if (shouldAnalyze) {
            // Run AI analysis in background
            (async () => {
                try {
                    // Type assertion to access skills properly
                    const jobDoc = job as any;
                    const jobSkills = jobDoc.skills || jobDoc.requirements?.skills || [];

                    const analysis = await analyzeCVAgainstJob(
                        cvFilePath,
                        job.title,
                        job.description,
                        jobSkills
                    );

                    // Update candidate with AI analysis
                    await Candidate.findByIdAndUpdate(candidate._id, {
                        compatibilityScore: analysis.matchScore,
                        executiveSummary: analysis.aiSummary,
                        'aiAnalysis.matchScore': analysis.matchScore,
                        'aiAnalysis.skillsMatched': analysis.skillsMatched,
                        'aiAnalysis.skillsMissing': analysis.skillsMissing,
                        'aiAnalysis.aiSummary': analysis.aiSummary,
                        'aiAnalysis.strengths': analysis.strengths,
                        'aiAnalysis.concerns': analysis.concerns,
                        'aiAnalysis.recommendation': analysis.recommendation,
                        'aiAnalysis.analyzedAt': new Date(),
                        skills: analysis.skillsMatched,
                        // Auto-advance if good match
                        stage: analysis.matchScore >= 70 ? 'SCREENING' : 'SOURCING'
                    });

                    console.log(`✅ AI Analysis Complete: ${analysis.matchScore}% match for ${candidate.name}`);

                    // Trigger webhook
                    try {
                        const { triggerWebhook } = await import('../utils/webhook');
                        await triggerWebhook('NEW_APPLICATION', {
                            candidateId: candidate._id,
                            name: candidate.name,
                            email: candidate.email,
                            jobTitle: job.title,
                            jobId: job._id,
                            matchScore: analysis.matchScore,
                            recommendation: analysis.recommendation,
                            aiSummary: analysis.aiSummary
                        });
                    } catch (webhookError) {
                        console.error('Webhook error:', webhookError);
                    }

                } catch (aiError) {
                    console.error('AI Analysis Error:', aiError);
                    // Set fallback score
                    await Candidate.findByIdAndUpdate(candidate._id, {
                        compatibilityScore: 50,
                        executiveSummary: 'AI analysis pending - manual review required',
                        'aiAnalysis.recommendation': 'FAIR',
                        'aiAnalysis.analyzedAt': new Date()
                    });
                }
            })();
        } else {
            // Plan limit reached - skip AI analysis
            await Candidate.findByIdAndUpdate(candidate._id, {
                executiveSummary: 'AI analysis skipped: monthly plan limit reached',
                'aiAnalysis.recommendation': 'FAIR'
            });
        }

        // Immediate response to user
        res.status(201).json({
            success: true,
            message: 'Application submitted successfully!',
            data: {
                applicationId,
                candidateId: candidate._id,
                jobTitle: job.title,
                companyName: (job.company as any)?.name || 'Company',
                status: 'RECEIVED',
                aiStatus: 'ANALYZING', // AI is analyzing in background
                nextSteps: 'Our AI is analyzing your profile. You will receive an email with updates on your application status.'
            }
        });

    } catch (error: any) {
        console.error('Application error:', error);
        res.status(500).json({
            error: error.message || 'Failed to submit application'
        });
    }
});

// Check application status
router.get('/application/:id/status', param('id').isMongoId(), async (req: Request, res: Response): Promise<void> => {
    try {
        const candidate = await Candidate.findById(req.params.id)
            .populate('job', 'title')
            .select('name email stage compatibilityScore aiAnalysis createdAt');

        if (!candidate) {
            res.status(404).json({ error: 'Application not found' });
            return;
        }

        res.json({
            applicationId: `SA-${new Date(candidate.createdAt).getFullYear()}-${candidate._id.toString().slice(-6).toUpperCase()}`,
            name: candidate.name,
            jobTitle: (candidate.job as any)?.title,
            stage: candidate.stage,
            matchScore: candidate.compatibilityScore,
            aiStatus: candidate.aiAnalysis?.analyzedAt ? 'COMPLETE' : 'PENDING',
            recommendation: candidate.aiAnalysis?.recommendation,
            appliedAt: candidate.createdAt
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to get application status' });
    }
});

// Candidate Assessment - Get Questions
router.get('/assessment/questions', async (req: Request, res: Response) => {
    try {
        const { questionBank, getRandomQuestions } = await import('../services/questionBank');
        const questions = getRandomQuestions(5);
        const sanitizedQuestions = questions.map(({ correctAnswer, ...q }) => q);
        res.json({ questions: sanitizedQuestions });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch questions' });
    }
});

// Candidate Assessment - Submit
router.post('/assessment/:id/submit', param('id').isMongoId(), async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { answers, timeTaken, tabSwitches } = req.body;

        const candidate = await Candidate.findById(id);
        if (!candidate) {
            return res.status(404).json({ error: 'Candidate not found' });
        }

        // Calculate score
        let correctCount = 0;
        const { questionBank } = await import('../services/questionBank');

        for (const [qId, ans] of Object.entries(answers)) {
            const q = questionBank.find(item => item.id === qId);
            if (q && q.correctAnswer === ans) {
                correctCount++;
            }
        }

        const total = Object.keys(answers).length || 5;
        const score = Math.round((correctCount / total) * 100);

        // Update candidate
        candidate.assessmentScore = score;
        candidate.assessmentResults = {
            timeTaken,
            tabSwitches,
            submittedAt: new Date(),
            questionsTotal: total,
            correctCount
        };

        if (score >= 70 && candidate.stage === 'SCREENING') {
            candidate.stage = 'AI_INTERVIEW';
        }

        await candidate.save();

        try {
            const { triggerWebhook } = await import('../utils/webhook');
            await triggerWebhook('ASSESSMENT_COMPLETED', {
                candidateId: candidate._id,
                name: candidate.name,
                score: candidate.assessmentScore,
                tabSwitches: candidate.assessmentResults.tabSwitches
            });
        } catch (e) { }

        res.json({
            message: 'Assessment submitted successfully',
            score,
            status: score >= 70 ? 'QUALIFIED' : 'PENDING_REVIEW'
        });

    } catch (error) {
        console.error('Submit assessment error:', error);
        res.status(500).json({ error: 'Failed to submit assessment' });
    }
});

export default router;
