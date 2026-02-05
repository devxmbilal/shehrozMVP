import { Router, Response } from 'express';
import { query, validationResult } from 'express-validator';
import ActivityLog from '../models/ActivityLog';
import { authMiddleware, AuthRequest, adminAndAbove } from '../middleware/auth';

const router = Router();

router.use(authMiddleware as any);

// Get activity logs (Admin+ only)
router.get(
    '/',
    adminAndAbove as any,
    [
        query('page').optional().isInt({ min: 1 }),
        query('limit').optional().isInt({ min: 1, max: 100 }),
        query('action').optional().isString(),
        query('userId').optional().isMongoId(),
    ],
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                res.status(400).json({ errors: errors.array() });
                return;
            }

            const page = parseInt(req.query.page as string) || 1;
            const limit = parseInt(req.query.limit as string) || 50;
            const skip = (page - 1) * limit;

            const filter: Record<string, unknown> = {};

            // Super Admin sees all, others see only their company
            if (req.user?.role !== 'SUPER_ADMIN') {
                filter.company = req.user?.company;
            }

            if (req.query.action) {
                filter.action = req.query.action;
            }
            if (req.query.userId) {
                filter.user = req.query.userId;
            }

            const [logs, total] = await Promise.all([
                ActivityLog.find(filter)
                    .populate('user', 'name email role')
                    .sort({ createdAt: -1 })
                    .skip(skip)
                    .limit(limit),
                ActivityLog.countDocuments(filter),
            ]);

            res.json({
                logs,
                pagination: {
                    page,
                    limit,
                    total,
                    pages: Math.ceil(total / limit),
                },
            });
        } catch (error) {
            console.error('Get activity logs error:', error);
            res.status(500).json({ error: 'Failed to fetch activity logs' });
        }
    }
);

// Get activity stats (Admin+ only)
router.get('/stats', adminAndAbove as any, async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const filter: Record<string, unknown> = {};
        if (req.user?.role !== 'SUPER_ADMIN') {
            filter.company = req.user?.company;
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const [totalToday, totalWeek, byAction] = await Promise.all([
            ActivityLog.countDocuments({ ...filter, createdAt: { $gte: today } }),
            ActivityLog.countDocuments({
                ...filter,
                createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
            }),
            ActivityLog.aggregate([
                { $match: filter },
                { $group: { _id: '$action', count: { $sum: 1 } } },
                { $sort: { count: -1 } },
                { $limit: 10 },
            ]),
        ]);

        res.json({
            stats: {
                totalToday,
                totalWeek,
                byAction: byAction.reduce((acc, item) => {
                    acc[item._id] = item.count;
                    return acc;
                }, {} as Record<string, number>),
            },
        });
    } catch (error) {
        console.error('Get activity stats error:', error);
        res.status(500).json({ error: 'Failed to fetch activity stats' });
    }
});

export default router;
