import { Router, Response } from 'express';
import { body } from 'express-validator';
import { Company } from '../models';
import { authMiddleware, AuthRequest, adminAndAbove } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// Get company details
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const company = await Company.findById(req.user?.company);
        if (!company) {
            res.status(404).json({ error: 'Company not found' });
            return;
        }
        res.json({ company });
    } catch (error) {
        console.error('Get company error:', error);
        res.status(500).json({ error: 'Failed to fetch company' });
    }
});

// Update company branding (Admin only)
router.put(
    '/branding',
    adminAndAbove as any,
    [
        body('name').optional().trim().notEmpty(),
        body('logo').optional().isString(),
        body('primaryColor').optional().matches(/^#[0-9A-Fa-f]{6}$/),
        body('secondaryColor').optional().matches(/^#[0-9A-Fa-f]{6}$/),
    ],
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const { name, logo, primaryColor, secondaryColor } = req.body;

            const company = await Company.findByIdAndUpdate(
                req.user?.company,
                { $set: { name, logo, primaryColor, secondaryColor } },
                { new: true, runValidators: true }
            );

            if (!company) {
                res.status(404).json({ error: 'Company not found' });
                return;
            }

            res.json({ company });
        } catch (error) {
            console.error('Update branding error:', error);
            res.status(500).json({ error: 'Failed to update branding' });
        }
    }
);

export default router;
