import { Router, Response } from 'express';
import { body } from 'express-validator';
import multer from 'multer';
import { Company } from '../models';
import { authMiddleware, AuthRequest, adminAndAbove } from '../middleware/auth';
import { logActivity } from '../utils/logger';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.use(authMiddleware);

// ... keep Get company details ...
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

// Update company branding
router.put(
    '/branding',
    adminAndAbove as any,
    [
        body('name').optional().trim().notEmpty(),
        body('primaryColor').optional().matches(/^#[0-9A-Fa-f]{6}$/),
        body('secondaryColor').optional().matches(/^#[0-9A-Fa-f]{6}$/),
    ],
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const { name, primaryColor, secondaryColor } = req.body;

            const company = await Company.findByIdAndUpdate(
                req.user?.company,
                { $set: { name, primaryColor, secondaryColor } },
                { new: true, runValidators: true }
            );

            if (!company) {
                res.status(404).json({ error: 'Company not found' });
                return;
            }

            // Log activity
            await logActivity(
                req.user!._id,
                req.user!.company,
                'UPDATE_SETTINGS',
                'Company',
                company._id as string,
                `Updated company branding and colors`
            );

            res.json({ company });
        } catch (error) {
            console.error('Update branding error:', error);
            res.status(500).json({ error: 'Failed to update branding' });
        }
    }
);

// Upload Logo
router.post(
    '/logo',
    adminAndAbove as any,
    upload.single('logo'),
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            if (!req.file) {
                res.status(400).json({ error: 'No file uploaded' });
                return;
            }

            // In a real app, save to S3/Cloudinary. Here we use a data URI for demo simplicity
            const logoUri = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;

            const company = await Company.findByIdAndUpdate(
                req.user?.company,
                { $set: { logo: logoUri } },
                { new: true }
            );

            res.json({ company, logo: logoUri });
        } catch (error) {
            console.error('Logo upload error:', error);
            res.status(500).json({ error: 'Failed to upload logo' });
        }
    }
);

export default router;
