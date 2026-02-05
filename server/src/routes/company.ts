import { Router, Response } from 'express';
import { body } from 'express-validator';
import { Company, Job, Candidate, SystemConfig, UsageEvent } from '../models';
import { authMiddleware, AuthRequest, adminAndAbove } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

const getMonthRange = (date = new Date()) => {
    const start = new Date(date.getFullYear(), date.getMonth(), 1);
    const end = new Date(date.getFullYear(), date.getMonth() + 1, 1);
    return { start, end };
};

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

// Get company plan usage and limits
router.get('/usage', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const company = await Company.findById(req.user?.company);
        if (!company) {
            res.status(404).json({ error: 'Company not found' });
            return;
        }

        const { start, end } = getMonthRange();

        const [jobCount, analyzedCount, directAnalysisCount, config] = await Promise.all([
            Job.countDocuments({ company: company._id }),
            Candidate.countDocuments({
                company: company._id,
                'aiAnalysis.analyzedAt': { $gte: start, $lt: end },
            }),
            UsageEvent.countDocuments({
                company: company._id,
                type: 'CV_ANALYSIS',
                createdAt: { $gte: start, $lt: end },
            }),
            SystemConfig.findOne({ key: 'main' }),
        ]);

        const planConfig = config?.subscriptionPlans?.find(p => p.key === company.subscriptionPlan);

        const maxJobs = company.maxJobs;
        const maxCandidatesPerMonth = company.maxCandidatesPerMonth;

        const totalAnalyses = analyzedCount + directAnalysisCount;

        res.json({
            plan: {
                key: company.subscriptionPlan,
                name: planConfig?.name || company.subscriptionPlan,
            },
            limits: {
                maxJobs,
                maxRecruiters: company.maxRecruiters,
                maxCandidatesPerMonth,
            },
            usage: {
                jobs: jobCount,
                cvAnalysesThisMonth: totalAnalyses,
            },
            remaining: {
                jobs: maxJobs === -1 ? -1 : Math.max(maxJobs - jobCount, 0),
                cvAnalysesThisMonth: maxCandidatesPerMonth === -1 ? -1 : Math.max(maxCandidatesPerMonth - totalAnalyses, 0),
            },
            subscriptionEndDate: company.subscriptionEndDate,
            isActive: company.isActive,
        });
    } catch (error) {
        console.error('Get company usage error:', error);
        res.status(500).json({ error: 'Failed to fetch company usage' });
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
