import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { AuthRequest, authMiddleware, adminAndAbove } from '../middleware/auth';
import { EmailConfig, ProcessedEmail } from '../models';
import {
    startEmailAgent,
    stopEmailAgent,
    getAgentStatus,
    isAgentRunning
} from '../services/emailAgent';

const router = Router();

// Helper to extract company ID from potentially populated field
const getCompanyId = (company: any): string | null => {
    if (!company) return null;
    // If it's already a string
    if (typeof company === 'string') return company;
    // If it has _id (populated object)
    if (company._id) return company._id.toString();
    // If it's an ObjectId
    if (company.toString) return company.toString();
    return null;
};

// All routes require authentication and admin access
router.use(authMiddleware);
router.use(adminAndAbove);

/**
 * Get email agent status and configuration
 */
router.get('/status', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const companyId = getCompanyId(req.user?.company);
        if (!companyId) {
            res.status(400).json({ error: 'Company not found' });
            return;
        }

        const status = await getAgentStatus(companyId);
        res.json(status);
    } catch (error) {
        console.error('Get agent status error:', error);
        res.status(500).json({ error: 'Failed to get agent status' });
    }
});

/**
 * Get or create email configuration
 */
router.get('/config', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const companyId = getCompanyId(req.user?.company);
        if (!companyId) {
            res.status(400).json({ error: 'Company not found' });
            return;
        }

        let config = await EmailConfig.findOne({ company: companyId });

        if (!config) {
            // Return default config without saving to DB (avoid validation error)
            res.json({
                config: {
                    email: '',
                    hasPassword: false,
                    imapHost: 'imap.gmail.com',
                    imapPort: 993,
                    isActive: false,
                    pollingInterval: 5,
                    autoAddThreshold: 70,
                    lastProcessedAt: undefined,
                    totalProcessed: 0,
                    totalCandidatesAdded: 0
                }
            });
            return;
        }

        // Don't send the full password
        res.json({
            config: {
                email: config.email,
                hasPassword: !!config.appPassword,
                imapHost: config.imapHost,
                imapPort: config.imapPort,
                isActive: config.isActive,
                pollingInterval: config.pollingInterval,
                autoAddThreshold: config.autoAddThreshold,
                targetJobIds: config.targetJobIds || (config.targetJobId ? [config.targetJobId] : []),
                lastProcessedAt: config.lastProcessedAt,
                totalProcessed: config.totalProcessed,
                totalCandidatesAdded: config.totalCandidatesAdded
            }
        });
    } catch (error) {
        console.error('Get config error:', error);
        res.status(500).json({ error: 'Failed to get configuration' });
    }
});

/**
 * Update email configuration
 */
router.put(
    '/config',
    [
        body('email').optional().isEmail(),
        body('appPassword').optional().isString(),
        body('pollingInterval').optional().isInt({ min: 1, max: 60 }),
        body('autoAddThreshold').optional().isInt({ min: 0, max: 100 }),
    ],
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                res.status(400).json({ errors: errors.array() });
                return;
            }

            const companyId = getCompanyId(req.user?.company);
            if (!companyId) {
                res.status(400).json({ error: 'Company not found' });
                return;
            }
            const { email, appPassword, pollingInterval, autoAddThreshold, targetJobIds } = req.body;

            let config = await EmailConfig.findOne({ company: companyId });

            if (!config) {
                config = new EmailConfig({ company: companyId });
            }

            if (email !== undefined) config.email = email;
            if (appPassword !== undefined) config.appPassword = appPassword;
            if (pollingInterval !== undefined) config.pollingInterval = pollingInterval;
            if (autoAddThreshold !== undefined) config.autoAddThreshold = autoAddThreshold;

            if (targetJobIds !== undefined) {
                config.targetJobIds = targetJobIds;
                config.targetJobId = targetJobIds.length > 0 ? targetJobIds[0] : null;
            }

            await config.save();

            res.json({
                message: 'Configuration updated',
                config: {
                    email: config.email,
                    hasPassword: !!config.appPassword,
                    pollingInterval: config.pollingInterval,
                    autoAddThreshold: config.autoAddThreshold,
                    targetJobIds: config.targetJobIds
                }
            });
        } catch (error) {
            console.error('Update config error:', error);
            res.status(500).json({ error: 'Failed to update configuration' });
        }
    }
);

/**
 * Start email agent
 */
router.post('/start', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const companyId = getCompanyId(req.user?.company);
        if (!companyId) {
            res.status(400).json({ error: 'Company not found' });
            return;
        }

        const config = await EmailConfig.findOne({ company: companyId });
        if (!config?.email || !config?.appPassword) {
            res.status(400).json({ error: 'Please configure email credentials first' });
            return;
        }

        const success = await startEmailAgent(companyId);

        if (success) {
            res.json({ message: 'Email agent started successfully', isRunning: true });
        } else {
            res.status(500).json({ error: 'Failed to start email agent' });
        }
    } catch (error) {
        console.error('Start agent error:', error);
        res.status(500).json({ error: 'Failed to start email agent' });
    }
});

/**
 * Stop email agent
 */
router.post('/stop', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const companyId = getCompanyId(req.user?.company);
        if (!companyId) {
            res.status(400).json({ error: 'Company not found' });
            return;
        }

        stopEmailAgent(companyId);

        // Update config
        await EmailConfig.findOneAndUpdate(
            { company: companyId },
            { isActive: false }
        );

        res.json({ message: 'Email agent stopped', isRunning: false });
    } catch (error) {
        console.error('Stop agent error:', error);
        res.status(500).json({ error: 'Failed to stop email agent' });
    }
});

/**
 * Get processing logs
 */
router.get('/logs', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const companyId = getCompanyId(req.user?.company);
        if (!companyId) {
            res.status(400).json({ error: 'Company not found' });
            return;
        }
        const { page = 1, limit = 20, status } = req.query;

        const query: any = { company: companyId };
        if (status) query.status = status;

        const logs = await ProcessedEmail.find(query)
            .sort({ createdAt: -1 })
            .skip((Number(page) - 1) * Number(limit))
            .limit(Number(limit))
            .populate('matchedJob', 'title')
            .populate('candidateCreated', 'name email');

        const total = await ProcessedEmail.countDocuments(query);

        res.json({
            logs,
            pagination: {
                page: Number(page),
                limit: Number(limit),
                total,
                pages: Math.ceil(total / Number(limit))
            }
        });
    } catch (error) {
        console.error('Get logs error:', error);
        res.status(500).json({ error: 'Failed to get processing logs' });
    }
});

/**
 * Get single processed email details
 */
router.get('/logs/:id', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const companyId = getCompanyId(req.user?.company);
        const log = await ProcessedEmail.findOne({
            _id: req.params.id,
            company: companyId
        })
            .populate('matchedJob', 'title description')
            .populate('candidateCreated', 'name email stage');

        if (!log) {
            res.status(404).json({ error: 'Log not found' });
            return;
        }

        res.json({ log });
    } catch (error) {
        console.error('Get log error:', error);
        res.status(500).json({ error: 'Failed to get log details' });
    }
});

/**
 * Manually process a specific email again
 */
router.post('/reprocess/:id', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const companyId = getCompanyId(req.user?.company);
        const log = await ProcessedEmail.findOne({
            _id: req.params.id,
            company: companyId
        });

        if (!log) {
            res.status(404).json({ error: 'Log not found' });
            return;
        }

        // Reset status for reprocessing
        log.status = 'PENDING';
        log.errorMessage = undefined;
        await log.save();

        res.json({ message: 'Email queued for reprocessing' });
    } catch (error) {
        console.error('Reprocess error:', error);
        res.status(500).json({ error: 'Failed to queue reprocessing' });
    }
});

export default router;
