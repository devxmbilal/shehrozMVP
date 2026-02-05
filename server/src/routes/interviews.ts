import { Router, Response } from 'express';
import { body, validationResult, param } from 'express-validator';
import { Interview, Candidate, Job, Company } from '../models';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { generateInterviewQuestions } from '../services/gemini/questionGenerator';
import { sendScheduledInterviewInvitation } from '../services/emailService';

const router = Router();
router.use(authMiddleware);

// Get interviews
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { status, candidateId } = req.query;

        // Filter by company via candidate's job
        const filter: Record<string, unknown> = {
            interviewer: req.user?._id,
            company: req.user?.company  // Company filter for isolation
        };

        if (status) filter.status = status;
        if (candidateId) filter.candidate = candidateId;

        const interviews = await Interview.find(filter)
            .populate('candidate', 'name email compatibilityScore')
            .sort({ scheduledAt: 1, createdAt: -1 });

        res.json({ interviews });
    } catch (error) {
        console.error('Get interviews error:', error);
        res.status(500).json({ error: 'Failed to fetch interviews' });
    }
});


// Get single interview
router.get('/:id', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const interview = await Interview.findById(req.params.id)
            .populate('candidate')
            .populate('interviewer', 'name email');

        if (!interview) {
            res.status(404).json({ error: 'Interview not found' });
            return;
        }

        res.json({ interview });
    } catch (error) {
        console.error('Get interview error:', error);
        res.status(500).json({ error: 'Failed to fetch interview' });
    }
});

// Create interview
router.post(
    '/',
    [
        body('candidateId').isMongoId(),
        body('scheduledAt').optional().isISO8601(),
        body('interviewDate').optional().isString(),
        body('interviewTime').optional().isString(),
    ],
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                res.status(400).json({ errors: errors.array() });
                return;
            }

            const { candidateId, scheduledAt } = req.body;

            // Get candidate and job
            const candidate = await Candidate.findById(candidateId);
            if (!candidate) {
                res.status(404).json({ error: 'Candidate not found' });
                return;
            }

            const job = await Job.findOne({ _id: candidate.job, company: req.user?.company });
            if (!job) {
                res.status(404).json({ error: 'Job not found' });
                return;
            }

            // Generate questions if candidate has suggested questions
            let questions = candidate.suggestedQuestions
                ? [
                    ...(candidate.suggestedQuestions.technical || []).map(q => ({ question: q })),
                    ...(candidate.suggestedQuestions.behavioral || []).map(q => ({ question: q })),
                    ...(candidate.suggestedQuestions.leadership || []).map(q => ({ question: q })),
                ].slice(0, 10)
                : [];

            // If insufficient suggested questions, generate new ones
            if (questions.length < 5) {
                console.log('Insufficient suggested questions, generating fresh ones...');
                const generated = await generateInterviewQuestions(job.description, candidate.cvText);

                // Merge keeping existing ones if any, but prioritized generated ones to ensure fresh 10
                const existingQs = new Set(questions.map(q => q.question));
                const newQs = generated.filter(q => !existingQs.has(q)).map(q => ({ question: q }));

                questions = [...questions, ...newQs].slice(0, 10);
            }

            const interview = new Interview({
                candidate: candidateId,
                interviewer: req.user?._id,
                company: req.user?.company,  // Company for isolation
                questions,
                scheduledAt: scheduledAt ? new Date(scheduledAt) : undefined,
                status: 'SCHEDULED',
            });


            await interview.save();

            // Update candidate stage
            candidate.stage = 'MANUAL_INTERVIEW';
            await candidate.save();

            // Send scheduled interview email if date/time provided
            if (req.body.interviewDate && req.body.interviewTime) {
                try {
                    const company = await Company.findById(req.user?.company);

                    await sendScheduledInterviewInvitation({
                        candidateName: candidate.name,
                        candidateEmail: candidate.email,
                        jobTitle: job.title,
                        companyName: company?.name || 'Our Company',
                        interviewDate: req.body.interviewDate,
                        interviewTime: req.body.interviewTime,
                        interviewerName: req.user?.name
                    });
                    console.log('✅ Scheduled interview email sent');
                } catch (emailErr) {
                    console.error('Failed to send scheduled interview email:', emailErr);
                    // Don't fail request if email fails
                }
            }

            res.status(201).json({ interview });
        } catch (error) {
            console.error('Create interview error:', error);
            res.status(500).json({ error: 'Failed to create interview' });
        }
    }
);

// Generate questions for interview
router.post('/:id/generate-questions', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const interview = await Interview.findById(req.params.id).populate('candidate');
        if (!interview) {
            res.status(404).json({ error: 'Interview not found' });
            return;
        }

        const candidate = interview.candidate as any;
        const job = await Job.findById(candidate.job);
        if (!job) {
            res.status(404).json({ error: 'Job not found' });
            return;
        }

        const questions = await generateInterviewQuestions(job.description, candidate.cvText);
        interview.questions = questions.map(q => ({ question: q }));
        await interview.save();

        res.json({ questions: interview.questions });
    } catch (error) {
        console.error('Generate questions error:', error);
        res.status(500).json({ error: 'Failed to generate questions' });
    }
});

// Update interview scores
router.put(
    '/:id/scores',
    [
        param('id').isMongoId(),
        body('questions').isArray(),
        body('notes').optional().isString(),
        body('overallScore').optional().isInt({ min: 0, max: 100 }),
    ],
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const { questions, notes, overallScore } = req.body;

            const interview = await Interview.findById(req.params.id);
            if (!interview) {
                res.status(404).json({ error: 'Interview not found' });
                return;
            }

            interview.questions = questions;
            if (notes) interview.notes = notes;
            if (overallScore !== undefined) interview.overallScore = overallScore;
            interview.status = 'IN_PROGRESS';

            await interview.save();

            res.json({ interview });
        } catch (error) {
            console.error('Update scores error:', error);
            res.status(500).json({ error: 'Failed to update scores' });
        }
    }
);

// Complete interview
router.post('/:id/complete', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { status: candidateStatus } = req.body; // SELECTED, SHORTLISTED, REJECTED

        const interview = await Interview.findById(req.params.id);
        if (!interview) {
            res.status(404).json({ error: 'Interview not found' });
            return;
        }

        interview.status = 'COMPLETED';
        interview.completedAt = new Date();
        await interview.save();

        // Update candidate status if provided
        if (candidateStatus) {
            await Candidate.findByIdAndUpdate(interview.candidate, {
                stage: candidateStatus === 'SELECTED' ? 'SELECTED' : candidateStatus === 'REJECTED' ? 'REJECTED' : 'MANUAL_INTERVIEW',
            });
        }

        if (candidateStatus === 'SELECTED') {
            const { triggerWebhook } = await import('../utils/webhook');
            const candidate = await Candidate.findById(interview.candidate);
            await triggerWebhook('CANDIDATE_SELECTED', {
                candidateId: interview.candidate,
                name: candidate?.name,
                email: candidate?.email,
                overallScore: interview.overallScore
            });
        }

        res.json({ interview });
    } catch (error) {
        console.error('Complete interview error:', error);
        res.status(500).json({ error: 'Failed to complete interview' });
    }
});

export default router;
