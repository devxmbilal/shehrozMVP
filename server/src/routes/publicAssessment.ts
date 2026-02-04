import { Router, Request, Response } from 'express';
import { body, validationResult, param } from 'express-validator';
import { Assessment, Candidate, Job, AssessmentConfig } from '../models';

const router = Router();

// ==================== PUBLIC ASSESSMENT ROUTES (No Auth Required) ====================

// Get assessment by token (for public access)
router.get('/token/:token', async (req: Request, res: Response): Promise<void> => {
    try {
        const { token } = req.params;

        const assessment = await Assessment.findOne({ assessmentToken: token })
            .populate('candidate', 'name email')
            .populate('job', 'title description')
            .populate('company', 'name logo');

        if (!assessment) {
            res.status(404).json({ error: 'Assessment not found or invalid link' });
            return;
        }

        // Check if token has expired
        if (assessment.tokenExpiresAt && new Date() > new Date(assessment.tokenExpiresAt)) {
            res.status(410).json({ error: 'This assessment link has expired. Please contact the recruiter.' });
            return;
        }

        // Check if already completed
        if (assessment.status === 'ROUND1_COMPLETE' || assessment.status === 'ROUND1_FAILED') {
            res.status(400).json({
                error: 'Assessment already completed',
                status: assessment.status,
                score: assessment.round1.percentage
            });
            return;
        }

        // Get config for pass percentage
        const config = await AssessmentConfig.findOne({ job: assessment.job });

        res.json({
            assessment: {
                _id: assessment._id,
                status: assessment.status,
                // Omit candidate details until verified
                job: assessment.job,
                company: assessment.company,
                round1: {
                    totalQuestions: assessment.round1.totalQuestions,
                    // Don't send questions yet - wait for verification
                    questions: [],
                    attempts: assessment.round1.attempts,
                },
                tokenExpiresAt: assessment.tokenExpiresAt,
            },
            config: {
                passPercentage: config?.round1PassPercentage || 60,
                timeLimit: 25, // minutes
            }
        });
    } catch (error) {
        console.error('Get assessment by token error:', error);
        res.status(500).json({ error: 'Failed to get assessment' });
    }
});

// Verify candidate email for this assessment
router.post('/token/:token/verify', [
    body('email').isEmail().normalizeEmail(),
], async (req: Request, res: Response): Promise<void> => {
    try {
        const { token } = req.params;
        const { email } = req.body;

        const assessment = await Assessment.findOne({ assessmentToken: token })
            .populate('candidate', 'name email')
            .populate('job', 'title description')
            .populate('company', 'name logo');

        if (!assessment) {
            res.status(404).json({ error: 'Assessment not found' });
            return;
        }

        // Check if email matches
        const candidate = assessment.candidate as any;
        if (candidate.email.toLowerCase() !== email.toLowerCase()) {
            res.status(401).json({ error: 'Email verification failed. Please enter the email where you received the link.' });
            return;
        }

        const config = await AssessmentConfig.findOne({ job: assessment.job });

        // Now safe to send everything
        const questionsWithoutAnswers = assessment.round1.questions.map(q => ({
            question: q.question,
            options: q.options,
            difficulty: q.difficulty
        }));

        res.json({
            success: true,
            assessment: {
                _id: assessment._id,
                status: assessment.status,
                candidate: assessment.candidate,
                job: assessment.job,
                company: assessment.company,
                round1: {
                    totalQuestions: assessment.round1.totalQuestions,
                    questions: questionsWithoutAnswers,
                    attempts: assessment.round1.attempts,
                    startedAt: assessment.round1.startedAt,
                    expiresAt: assessment.round1.expiresAt,
                },
                tokenExpiresAt: assessment.tokenExpiresAt,
            }
        });
    } catch (error) {
        console.error('Verify email error:', error);
        res.status(500).json({ error: 'Verification failed' });
    }
});

// Start assessment (candidate clicks start button)
router.post('/token/:token/start', async (req: Request, res: Response): Promise<void> => {
    try {
        const { token } = req.params;

        const assessment = await Assessment.findOne({ assessmentToken: token });

        if (!assessment) {
            res.status(404).json({ error: 'Assessment not found' });
            return;
        }

        // Check if token has expired
        if (assessment.tokenExpiresAt && new Date() > new Date(assessment.tokenExpiresAt)) {
            res.status(410).json({ error: 'This assessment link has expired' });
            return;
        }

        // Check if already in progress or completed
        if (assessment.status !== 'PENDING') {
            res.status(400).json({
                error: 'Assessment already started or completed',
                status: assessment.status
            });
            return;
        }

        // Start the assessment
        assessment.status = 'ROUND1_IN_PROGRESS';
        assessment.round1.attempts = 1;
        assessment.round1.startedAt = new Date();
        assessment.round1.expiresAt = new Date(Date.now() + 25 * 60 * 1000); // 25 minutes from now

        await assessment.save();

        res.json({
            message: 'Assessment started!',
            expiresAt: assessment.round1.expiresAt,
        });
    } catch (error) {
        console.error('Start assessment by token error:', error);
        res.status(500).json({ error: 'Failed to start assessment' });
    }
});

// Submit assessment answers
router.post('/token/:token/submit', [
    body('answers').isObject().withMessage('Answers must be an object'),
], async (req: Request, res: Response): Promise<void> => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            res.status(400).json({ errors: errors.array() });
            return;
        }

        const { token } = req.params;
        const { answers } = req.body; // { "0": 2, "1": 1, ... } questionIndex -> selectedOption

        const assessment = await Assessment.findOne({ assessmentToken: token })
            .populate('candidate', 'name email')
            .populate('job', 'title');

        if (!assessment) {
            res.status(404).json({ error: 'Assessment not found' });
            return;
        }

        // Check if in progress
        if (assessment.status !== 'ROUND1_IN_PROGRESS') {
            res.status(400).json({ error: 'Assessment is not in progress' });
            return;
        }

        // Check if time expired (allow 1 minute grace period)
        if (assessment.round1.expiresAt && new Date() > new Date(assessment.round1.expiresAt.getTime() + 60000)) {
            assessment.status = 'ROUND1_FAILED';
            assessment.round1.completedAt = new Date();
            await assessment.save();
            res.status(400).json({ error: 'Assessment time has expired' });
            return;
        }

        // Calculate score
        let correctCount = 0;
        const questions = assessment.round1.questions;

        for (let i = 0; i < questions.length; i++) {
            const userAnswer = answers[i.toString()];
            if (userAnswer !== undefined && userAnswer === questions[i].correctAnswer) {
                correctCount++;
            }
        }

        const percentage = Math.round((correctCount / questions.length) * 100);

        // Get pass percentage from config
        const config = await AssessmentConfig.findOne({ job: assessment.job });
        const passPercentage = config?.round1PassPercentage || 60;
        const passed = percentage >= passPercentage;

        // Update assessment
        assessment.round1.answers = new Map(Object.entries(answers).map(([k, v]) => [k, Number(v)]));
        assessment.round1.score = correctCount;
        assessment.round1.percentage = percentage;
        assessment.round1.passed = passed;
        assessment.round1.completedAt = new Date();
        assessment.status = passed ? 'ROUND1_COMPLETE' : 'ROUND1_FAILED';

        await assessment.save();

        // Update candidate stage if passed
        if (passed) {
            await Candidate.findByIdAndUpdate(assessment.candidate, { stage: 'MANUAL_INTERVIEW' });
        }

        res.json({
            message: passed ? 'Congratulations! You passed the assessment!' : 'Assessment completed',
            result: {
                score: correctCount,
                total: questions.length,
                percentage,
                passed,
                passPercentage,
            }
        });
    } catch (error) {
        console.error('Submit assessment error:', error);
        res.status(500).json({ error: 'Failed to submit assessment' });
    }
});

export default router;
