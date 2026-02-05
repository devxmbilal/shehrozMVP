import { Router, Response } from 'express';
import { body, validationResult, param } from 'express-validator';
import { Assessment, AssessmentConfig, Candidate, Job, Company } from '../models';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { generateMCQs, calculateScore } from '../services/ai/mcqGenerator';
import { logActivity } from '../utils/logger';
import { sendAssessmentInvitation, generateAssessmentToken } from '../services/emailService';

const router = Router();

router.use(authMiddleware);

// ==================== ASSESSMENT CONFIG ====================

// Get assessment config for a job
router.get('/config/:jobId', param('jobId').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        // Verify job belongs to user's company
        const job = await Job.findOne({ _id: req.params.jobId, company: req.user?.company });
        if (!job) {
            res.status(404).json({ error: 'Job not found' });
            return;
        }

        let config = await AssessmentConfig.findOne({ job: req.params.jobId });

        if (!config) {
            // Return defaults if no config exists
            config = new AssessmentConfig({
                job: req.params.jobId,
                round1PassPercentage: 60,
                round2PassPercentage: 70,
                round1QuestionCount: 20,
                round2QuestionCount: 10,
            });
        }

        res.json({ config });
    } catch (error) {
        console.error('Get config error:', error);
        res.status(500).json({ error: 'Failed to get config' });
    }
});

// Update assessment config for a job
router.put('/config/:jobId', [
    param('jobId').isMongoId(),
    body('round1PassPercentage').optional().isInt({ min: 0, max: 100 }),
    body('round2PassPercentage').optional().isInt({ min: 0, max: 100 }),
    body('round1QuestionCount').optional().isInt({ min: 5, max: 50 }),
    body('round2QuestionCount').optional().isInt({ min: 5, max: 50 }),
], async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            res.status(400).json({ errors: errors.array() });
            return;
        }

        // Verify job belongs to user's company
        const job = await Job.findOne({ _id: req.params.jobId, company: req.user?.company });
        if (!job) {
            res.status(404).json({ error: 'Job not found' });
            return;
        }

        const config = await AssessmentConfig.findOneAndUpdate(
            { job: req.params.jobId },
            { $set: req.body },
            { new: true, upsert: true }
        );

        await logActivity(
            req.user!._id,
            req.user!.company,
            'UPDATE_ASSESSMENT_CONFIG',
            'Job',
            req.params.jobId,
            `Updated assessment config: Pass % = ${config.round1PassPercentage}/${config.round2PassPercentage}`
        );

        res.json({ config, message: 'Config updated' });
    } catch (error) {
        console.error('Update config error:', error);
        res.status(500).json({ error: 'Failed to update config' });
    }
});

// ==================== ASSESSMENT MANAGEMENT ====================

// Start assessment for a candidate
router.post('/start/:candidateId', param('candidateId').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const candidate = await Candidate.findById(req.params.candidateId);
        if (!candidate) {
            res.status(404).json({ error: 'Candidate not found' });
            return;
        }

        // Verify job belongs to user's company
        const job = await Job.findOne({ _id: candidate.job, company: req.user?.company });
        if (!job) {
            res.status(404).json({ error: 'Job not found' });
            return;
        }

        // Check if candidate has a valid email (not placeholder)
        const isPlaceholderEmail = !candidate.email ||
            candidate.email.includes('placeholder') ||
            candidate.email.includes('example.com') ||
            !candidate.email.includes('@');

        if (isPlaceholderEmail) {
            res.status(400).json({
                error: 'Candidate does not have a valid email address. Please update the candidate email before starting assessment.',
                requiresEmail: true,
                candidateId: candidate._id
            });
            return;
        }

        // Check if assessment already exists
        let assessment = await Assessment.findOne({
            candidate: req.params.candidateId,
            job: candidate.job
        });

        // Get config
        const config = await AssessmentConfig.findOne({ job: candidate.job });
        const questionCount = config?.round1QuestionCount || 20;
        const jobTitle = job.title;
        const jobDesc = job.description || '';


        // Handle existing assessment (Retry logic)
        if (assessment) {
            if (assessment.round1.passed || assessment.overrideRound1) {
                res.json({ assessment, message: 'Assessment already passed' });
                return;
            }

            if (assessment.round1.attempts >= 2) {
                res.status(403).json({ error: 'Maximum attempts (2) reached for this assessment.' });
                return;
            }

            // Retry: Generate NEW questions
            console.log(`🔄 Retrying: Generating ${questionCount} Fresh Easy MCQs for ${jobTitle}...`);
            const newQuestions = await generateMCQs(jobTitle, jobDesc, 'easy', questionCount);

            assessment.round1.questions = newQuestions;
            assessment.round1.answers = new Map();
            assessment.round1.score = 0;
            assessment.round1.percentage = 0;
            assessment.round1.passed = false;
            assessment.round1.startedAt = new Date();
            assessment.round1.expiresAt = new Date(Date.now() + 25 * 60 * 1000); // 25 Minutes
            assessment.round1.attempts += 1;
            assessment.status = 'ROUND1_IN_PROGRESS';

            await assessment.save();

            res.json({
                assessment,
                message: `Assessment started (Attempt ${assessment.round1.attempts}/2)`
            });
            return;
        }

        // Generate Round 1 questions
        console.log(`🔄 Generating ${questionCount} Easy MCQs for ${job.title}...`);
        const round1Questions = await generateMCQs(
            job.title,
            job.description || '',
            'easy',
            questionCount
        );

        // Generate unique token for public access (3 days validity)
        const assessmentToken = generateAssessmentToken();
        const tokenExpiresAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // 3 days

        // Create assessment
        assessment = new Assessment({
            candidate: candidate._id,
            job: candidate.job,
            company: req.user!.company,
            assessmentToken,
            tokenExpiresAt,
            round1: {
                questions: round1Questions,
                answers: {},
                score: 0,
                totalQuestions: round1Questions.length,
                percentage: 0,
                passed: false,
                attempts: 0, // Will become 1 when candidate starts
                expiresAt: new Date(Date.now() + 25 * 60 * 1000), // 25 Minutes test duration
            },
            status: 'PENDING', // Changed to PENDING until candidate starts
        });

        await assessment.save();

        // Update candidate stage safely using findByIdAndUpdate to avoid VersionError
        try {
            await Candidate.findByIdAndUpdate(candidate._id, {
                stage: 'AI_INTERVIEW',
                $set: { 'aiAnalysis.analyzedAt': new Date() }
            });
            console.log(`✅ Candidate ${candidate._id} stage updated to AI_INTERVIEW`);
        } catch (updateErr) {
            console.error('⚠️ Minor: Failed to update candidate stage, but assessment was created:', updateErr);
            // We continue because the assessment is already created and saved
        }

        // Get company name for email
        const company = await Company.findById(req.user!.company);
        const companyName = company?.name || 'Company';

        // Generate assessment link
        const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        const assessmentLink = `${baseUrl}/test/${assessmentToken}`;

        // Send invitation email
        const emailSent = await sendAssessmentInvitation({
            candidateName: candidate.name,
            candidateEmail: candidate.email,
            jobTitle: job.title,
            companyName: companyName,
            assessmentLink: assessmentLink,
            expiresIn: '3 days',
            questionCount: round1Questions.length,
            timeLimit: '25 minutes',
        });

        // Update invitation status
        if (emailSent) {
            assessment.invitationSent = true;
            assessment.invitationSentAt = new Date();
            await assessment.save();
        }

        await logActivity(
            req.user!._id,
            req.user!.company,
            'START_ASSESSMENT',
            'Candidate',
            (candidate._id as any).toString(),
            `Started assessment for ${candidate.name}${emailSent ? ' (invitation sent)' : ''}`
        );

        res.status(201).json({
            assessment,
            assessmentLink,
            emailSent,
            message: emailSent
                ? 'Assessment created and invitation sent to candidate!'
                : 'Assessment created. Please configure SMTP to send email invitations.'
        });
    } catch (error) {
        console.error('Start assessment error:', error);
        res.status(500).json({ error: 'Failed to start assessment' });
    }
});

// ==================== SPECIFIC GET ROUTES (Must be before /:id) ====================

// Get all assessments for company
router.get('/all', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const assessments = await Assessment.find({ company: req.user?.company })
            .populate('candidate', 'name email')
            .populate('job', 'title')
            .sort({ createdAt: -1 })
            .limit(100);

        res.json({ assessments });
    } catch (error) {
        console.error('Get all assessments error:', error);
        res.status(500).json({ error: 'Failed to get assessments' });
    }
});

// Get assessment by candidate ID
router.get('/candidate/:candidateId', param('candidateId').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const assessment = await Assessment.findOne({ candidate: req.params.candidateId })
            .populate('candidate', 'name email')
            .populate('job', 'title');

        if (!assessment) {
            res.status(404).json({ error: 'Assessment not found' });
            return;
        }

        const config = await AssessmentConfig.findOne({ job: assessment.job });

        res.json({
            assessment,
            config: {
                round1PassPercentage: config?.round1PassPercentage || 60,
                round2PassPercentage: config?.round2PassPercentage || 70,
            }
        });
    } catch (error) {
        console.error('Get candidate assessment error:', error);
        res.status(500).json({ error: 'Failed to get assessment' });
    }
});

// Get all assessments for a job
router.get('/job/:jobId/results', param('jobId').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const assessments = await Assessment.find({ job: req.params.jobId })
            .populate('candidate', 'name email')
            .sort({ createdAt: -1 });

        const config = await AssessmentConfig.findOne({ job: req.params.jobId });

        // Calculate stats
        const stats = {
            total: assessments.length,
            round1Passed: assessments.filter(a => a.round1.passed || a.overrideRound1).length,
            round2Passed: assessments.filter(a => a.round2.passed || a.overrideRound2).length,
            round3Passed: assessments.filter(a => a.round3.passed).length,
            hired: assessments.filter(a => a.finalDecision === 'HIRED').length,
        };

        res.json({ assessments, stats, config });
    } catch (error) {
        console.error('Get job assessments error:', error);
        res.status(500).json({ error: 'Failed to get assessments' });
    }
});

// ==================== GENERIC GET ROUTE ====================

// Get assessment details (ID)
router.get('/:id', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const assessment = await Assessment.findById(req.params.id)
            .populate('candidate', 'name email')
            .populate('job', 'title');

        if (!assessment) {
            res.status(404).json({ error: 'Assessment not found' });
            return;
        }

        // Get config for pass percentages
        const config = await AssessmentConfig.findOne({ job: assessment.job });

        res.json({
            assessment,
            config: {
                round1PassPercentage: config?.round1PassPercentage || 60,
                round2PassPercentage: config?.round2PassPercentage || 70,
            }
        });
    } catch (error) {
        console.error('Get assessment error:', error);
        res.status(500).json({ error: 'Failed to get assessment' });
    }
});

// Submit Round 1 answers
router.post('/:id/round1/submit', [
    param('id').isMongoId(),
    body('answers').isObject(),
], async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const assessment = await Assessment.findById(req.params.id);
        if (!assessment) {
            res.status(404).json({ error: 'Assessment not found' });
            return;
        }

        if (assessment.round1.completedAt) {
            res.status(400).json({ error: 'Round 1 already completed' });
            return;
        }

        // Calculate score
        const { score, percentage, totalQuestions } = calculateScore(
            assessment.round1.questions,
            req.body.answers
        );

        // Get pass percentage
        const config = await AssessmentConfig.findOne({ job: assessment.job });
        const passPercentage = config?.round1PassPercentage || 60;
        const passed = percentage >= passPercentage;

        // Update assessment
        assessment.round1.answers = new Map(Object.entries(req.body.answers));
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
    } catch (error) {
        console.error('Submit round 1 error:', error);
        res.status(500).json({ error: 'Failed to submit answers' });
    }
});

// Start Round 2 (generate questions)
router.post('/:id/round2/start', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const assessment = await Assessment.findById(req.params.id);
        if (!assessment) {
            res.status(404).json({ error: 'Assessment not found' });
            return;
        }

        // Check if eligible for Round 2
        if (!assessment.round1.passed && !assessment.overrideRound1) {
            res.status(400).json({ error: 'Candidate has not passed Round 1' });
            return;
        }

        if (assessment.round2.questions?.length > 0) {
            res.json({ assessment, message: 'Round 2 already started' });
            return;
        }

        const job = await Job.findById(assessment.job);
        if (!job) {
            res.status(404).json({ error: 'Job not found' });
            return;
        }

        // Get config
        const config = await AssessmentConfig.findOne({ job: assessment.job });
        const questionCount = config?.round2QuestionCount || 10;

        // Generate Round 2 HARD questions (unique/random per candidate)
        console.log(`🔄 Generating ${questionCount} Hard MCQs for ${job.title}...`);
        const round2Questions = await generateMCQs(
            job.title,
            job.description || '',
            'hard',
            questionCount
        );

        assessment.round2 = {
            questions: round2Questions,
            answers: new Map(),
            score: 0,
            totalQuestions: round2Questions.length,
            percentage: 0,
            passed: false,
            startedAt: new Date(),
            attempts: 1, // First attempt at Round 2
        };

        assessment.status = 'ROUND2_IN_PROGRESS';
        await assessment.save();

        res.json({
            assessment,
            message: 'Round 2 started with Hard questions'
        });
    } catch (error) {
        console.error('Start round 2 error:', error);
        res.status(500).json({ error: 'Failed to start Round 2' });
    }
});

// Submit Round 2 answers
router.post('/:id/round2/submit', [
    param('id').isMongoId(),
    body('answers').isObject(),
], async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const assessment = await Assessment.findById(req.params.id);
        if (!assessment) {
            res.status(404).json({ error: 'Assessment not found' });
            return;
        }

        if (assessment.round2.completedAt) {
            res.status(400).json({ error: 'Round 2 already completed' });
            return;
        }

        // Calculate score
        const { score, percentage, totalQuestions } = calculateScore(
            assessment.round2.questions,
            req.body.answers
        );

        // Get pass percentage
        const config = await AssessmentConfig.findOne({ job: assessment.job });
        const passPercentage = config?.round2PassPercentage || 70;
        const passed = percentage >= passPercentage;

        // Update assessment
        assessment.round2.answers = new Map(Object.entries(req.body.answers));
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
    } catch (error) {
        console.error('Submit round 2 error:', error);
        res.status(500).json({ error: 'Failed to submit answers' });
    }
});

// Schedule/Complete Round 3 (Physical Interview)
router.put('/:id/round3', [
    param('id').isMongoId(),
], async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const assessment = await Assessment.findById(req.params.id);
        if (!assessment) {
            res.status(404).json({ error: 'Assessment not found' });
            return;
        }

        const { scheduledAt, notes, rating, passed, complete } = req.body;

        if (scheduledAt) {
            assessment.round3.scheduledAt = new Date(scheduledAt);
            assessment.status = 'ROUND3_SCHEDULED';
        }

        if (notes) assessment.round3.notes = notes;
        if (rating) assessment.round3.rating = rating;

        if (complete) {
            assessment.round3.passed = passed === true;
            assessment.round3.completedAt = new Date();
            assessment.round3.conductedBy = req.user!._id;
            assessment.round3.conductedByName = req.user!.name;
            assessment.status = passed ? 'COMPLETED' : 'REJECTED';

            // Update candidate
            const candidate = await Candidate.findById(assessment.candidate);
            if (candidate) {
                candidate.stage = passed ? 'SELECTED' : 'REJECTED';
                await candidate.save();
            }
        }

        await assessment.save();

        res.json({ assessment, message: complete ? 'Round 3 completed' : 'Round 3 updated' });
    } catch (error) {
        console.error('Update round 3 error:', error);
        res.status(500).json({ error: 'Failed to update Round 3' });
    }
});

// Admin override - manually pass a failed round
router.put('/:id/override', [
    param('id').isMongoId(),
    body('round').isIn(['round1', 'round2']),
], async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const assessment = await Assessment.findById(req.params.id);
        if (!assessment) {
            res.status(404).json({ error: 'Assessment not found' });
            return;
        }

        const { round } = req.body;

        if (round === 'round1') {
            assessment.overrideRound1 = true;
            assessment.overrideRound1By = req.user!._id;
            assessment.status = 'ROUND1_COMPLETE';
        } else if (round === 'round2') {
            assessment.overrideRound2 = true;
            assessment.overrideRound2By = req.user!._id;
            assessment.status = 'ROUND2_COMPLETE';
        }

        await assessment.save();

        const candidate = await Candidate.findById(assessment.candidate);

        await logActivity(
            req.user!._id,
            req.user!.company,
            'OVERRIDE_ASSESSMENT',
            'Assessment',
            (assessment._id as any).toString(),
            `Override ${round} for ${candidate?.name || 'candidate'}`
        );

        res.json({
            assessment,
            message: `✅ ${round.toUpperCase()} overridden - Candidate can proceed`
        });
    } catch (error) {
        console.error('Override error:', error);
        res.status(500).json({ error: 'Failed to override' });
    }
});

// Final decision (hire/reject)
router.put('/:id/decision', [
    param('id').isMongoId(),
    body('decision').isIn(['HIRED', 'REJECTED']),
], async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const assessment = await Assessment.findById(req.params.id);
        if (!assessment) {
            res.status(404).json({ error: 'Assessment not found' });
            return;
        }

        assessment.finalDecision = req.body.decision;
        assessment.finalDecisionBy = req.user!._id;
        assessment.finalDecisionAt = new Date();
        assessment.status = req.body.decision === 'HIRED' ? 'COMPLETED' : 'REJECTED';

        await assessment.save();

        // Update candidate
        const candidate = await Candidate.findById(assessment.candidate);
        if (candidate) {
            candidate.stage = req.body.decision === 'HIRED' ? 'SELECTED' : 'REJECTED';
            await candidate.save();
        }

        await logActivity(
            req.user!._id,
            req.user!.company,
            req.body.decision === 'HIRED' ? 'HIRE_CANDIDATE' : 'REJECT_CANDIDATE',
            'Candidate',
            (assessment.candidate as any).toString(),
            `${req.body.decision} - ${candidate?.name || 'candidate'}`
        );

        res.json({ assessment, message: `Candidate ${req.body.decision.toLowerCase()}` });
    } catch (error) {
        console.error('Final decision error:', error);
        res.status(500).json({ error: 'Failed to update decision' });
    }
});

export default router;
