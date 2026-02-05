
import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { questionBank, getRandomQuestions } from '../services/questionBank';
import { User } from '../models';

const router = Router();

// Apply auth middleware
router.use(authMiddleware);

// Get random questions (excluding correct answers)
router.get('/questions', (req: AuthRequest, res: Response) => {
    const questions = getRandomQuestions(10);
    // Remove correctAnswer field before sending to client
    const sanitizedQuestions = questions.map(({ correctAnswer, ...q }) => q);
    res.json({ questions: sanitizedQuestions });
});

// Submit answers and get score
router.post(
    '/submit',
    [
        body('answers').isObject().withMessage('Answers must be an object map'),
    ],
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                res.status(400).json({ errors: errors.array() });
                return;
            }

            const { answers } = req.body; // { q1: 1, q2: 2, ... }
            let correctCount = 0;
            const totalQuestions = Object.keys(answers).length;

            // Calculate score
            for (const [questionId, selectedOptionIndex] of Object.entries(answers)) {
                const question = questionBank.find(q => q.id === questionId);
                if (question && question.correctAnswer === selectedOptionIndex) {
                    correctCount++;
                }
            }

            // Determine if passed (Need 9 out of 10)
            // If user answered less than 10, they might fail. 
            // We assume the frontend sends 10 answers.
            // But strict check: 9 correct required.

            const passed = correctCount >= 9;
            const status = passed ? 'QUALIFIED' : 'FAILED';

            // Update user status
            if (req.user) {
                await User.findByIdAndUpdate(req.user._id, {
                    assessmentStatus: status,
                    assessmentScore: correctCount
                });
            }

            res.json({
                score: correctCount,
                total: 10, // Assuming 10 questions given
                passed,
                message: passed
                    ? 'Congratulations! You have qualified for the next interview.'
                    : 'Unfortunately, you did not meet the passing criteria.'
            });

        } catch (error) {
            console.error('Assessment submit error:', error);
            res.status(500).json({ error: 'Failed to submit assessment' });
        }
    }
);

export default router;
