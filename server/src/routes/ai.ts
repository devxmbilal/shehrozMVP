import { Router, Response, NextFunction } from 'express';
import { body, validationResult } from 'express-validator';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { chatWithAgent } from '../services/gemini/chatAgent';

const router = Router();

// Chat with AI agent
router.post(
    '/chat',
    authMiddleware as any,
    [body('message').trim().notEmpty()],
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                res.status(400).json({ errors: errors.array() });
                return;
            }

            const { message, context } = req.body;

            const response = await chatWithAgent(message, {
                userName: req.user?.name,
                userRole: req.user?.role,
                context,
            });

            res.json({ response });
        } catch (error) {
            console.error('AI chat error:', error);
            res.status(500).json({ error: 'Failed to get AI response' });
        }
    }
);

export default router;
