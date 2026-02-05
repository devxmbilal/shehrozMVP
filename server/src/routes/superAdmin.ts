
import { Router, Response } from 'express';
import { body, param, query, validationResult } from 'express-validator';
import { User, Company, Job, Candidate, Interview, SystemConfig, PLAN_LIMITS } from '../models';
import { authMiddleware, AuthRequest, requireRole } from '../middleware/auth';

const router = Router();

// Apply auth middleware and require SUPER_ADMIN role
router.use(authMiddleware);
router.use(requireRole('SUPER_ADMIN'));

// ============= DASHBOARD =============
router.get('/dashboard', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const [
            totalCompanies,
            activeCompanies,
            totalUsers,
            totalJobs,
            totalCandidates,
            totalInterviews
        ] = await Promise.all([
            Company.countDocuments(),
            Company.countDocuments({ isActive: true }),
            User.countDocuments(),
            Job.countDocuments(),
            Candidate.countDocuments(),
            Interview.countDocuments()
        ]);

        // Get companies by subscription plan
        const companiesByPlan = await Company.aggregate([
            { $group: { _id: '$subscriptionPlan', count: { $sum: 1 } } }
        ]);

        const planCounts = companiesByPlan.reduce((acc, item) => {
            acc[item._id || 'FREE_TRIAL'] = item.count;
            return acc;
        }, {} as Record<string, number>);

        // Recent companies
        const recentCompanies = await Company.find()
            .sort({ createdAt: -1 })
            .limit(5)
            .select('name email subscriptionPlan isActive createdAt');

        res.json({
            stats: {
                companies: {
                    total: totalCompanies,
                    active: activeCompanies,
                    inactive: totalCompanies - activeCompanies
                },
                users: totalUsers,
                jobs: totalJobs,
                candidates: totalCandidates,
                interviews: totalInterviews,
                mrr: 0, // Calculate from subscriptions if needed
                companiesByPlan: planCounts
            },
            recentCompanies
        });
    } catch (error) {
        console.error('Super admin dashboard error:', error);
        res.status(500).json({ error: 'Failed to fetch dashboard data' });
    }
});

// ============= ANALYTICS =============
router.get('/analytics', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const [newCompanies, newUsers, newJobs, newCandidates] = await Promise.all([
            Company.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
            User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
            Job.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
            Candidate.countDocuments({ createdAt: { $gte: thirtyDaysAgo } })
        ]);

        // Companies over time (last 30 days)
        const companiesOverTime = await Company.aggregate([
            { $match: { createdAt: { $gte: thirtyDaysAgo } } },
            {
                $group: {
                    _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                    count: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } }
        ]);

        res.json({
            thisMonth: {
                newCompanies,
                newUsers,
                newJobs,
                newCandidates
            },
            trends: {
                companiesOverTime
            }
        });
    } catch (error) {
        console.error('Super admin analytics error:', error);
        res.status(500).json({ error: 'Failed to fetch analytics' });
    }
});

// ============= USERS =============
// List all users
router.get('/users', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { search, role, page = '1', limit = '20' } = req.query;
        const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

        const filter: any = {};
        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ];
        }
        if (role) filter.role = role;

        const [users, total] = await Promise.all([
            User.find(filter)
                .populate('company', 'name')
                .select('-password')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit as string)),
            User.countDocuments(filter)
        ]);

        res.json({ users, total, page: parseInt(page as string), pages: Math.ceil(total / parseInt(limit as string)) });
    } catch (error) {
        console.error('List users error:', error);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

// Update user
router.put('/users/:id', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { name, email, role, isActive } = req.body;

        const user = await User.findByIdAndUpdate(
            req.params.id,
            { $set: { name, email, role, isActive } },
            { new: true, runValidators: true }
        ).select('-password').populate('company', 'name');

        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }

        res.json({ user, message: 'User updated successfully' });
    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({ error: 'Failed to update user' });
    }
});

// Toggle user active status
router.patch('/users/:id/toggle-status', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }

        user.isActive = !user.isActive;
        await user.save();

        res.json({
            user: { _id: user._id, isActive: user.isActive },
            message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`
        });
    } catch (error) {
        console.error('Toggle user status error:', error);
        res.status(500).json({ error: 'Failed to toggle user status' });
    }
});

// Get single user
router.get('/users/:id', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const user = await User.findById(req.params.id).populate('company', 'name');
        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }

        res.json({ user });
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ error: 'Failed to fetch user' });
    }
});

// Update user
router.put('/users/:id', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { name, email, role, isActive, company } = req.body;

        // Check if trying to change own role
        if (req.user?._id.toString() === req.params.id && role && role !== req.user.role) {
            res.status(400).json({ error: 'Cannot change your own role' });
            return;
        }

        const updateData: any = {};
        if (name !== undefined) updateData.name = name;
        if (email !== undefined) updateData.email = email;
        if (role !== undefined) updateData.role = role;
        if (isActive !== undefined) updateData.isActive = isActive;
        if (company !== undefined) updateData.company = company || null;

        const user = await User.findByIdAndUpdate(
            req.params.id,
            { $set: updateData },
            { new: true }
        ).populate('company', 'name');

        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }

        res.json({ user, message: 'User updated successfully' });
    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({ error: 'Failed to update user' });
    }
});

// Delete user
router.delete('/users/:id', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }

        // Prevent deleting yourself
        if (user._id.toString() === req.user?._id.toString()) {
            res.status(400).json({ error: 'Cannot delete your own account' });
            return;
        }

        await User.findByIdAndDelete(req.params.id);
        res.json({ message: 'User deleted successfully' });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ error: 'Failed to delete user' });
    }
});

// ============= COMPANIES =============
// List all companies with stats
router.get('/companies', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { search, status, plan, page = '1', limit = '20' } = req.query;
        const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

        const filter: any = {};
        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ];
        }
        if (status === 'active') filter.isActive = true;
        if (status === 'inactive') filter.isActive = false;
        if (plan) filter.subscriptionPlan = plan;

        const [companies, total] = await Promise.all([
            Company.find(filter)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit as string)),
            Company.countDocuments(filter)
        ]);

        // Calculate stats for each company
        const companiesWithStats = await Promise.all(
            companies.map(async (company) => {
                const companyId = company._id;

                // Get all jobs for this company
                const jobIds = await Job.find({ company: companyId }).distinct('_id');

                const [recruiters, jobs, candidates] = await Promise.all([
                    User.countDocuments({ company: companyId }),
                    Job.countDocuments({ company: companyId }),
                    Candidate.countDocuments({ job: { $in: jobIds } })
                ]);

                return {
                    ...company.toObject(),
                    stats: {
                        recruiters,
                        jobs,
                        candidates
                    }
                };
            })
        );

        res.json({ companies: companiesWithStats, total, page: parseInt(page as string), pages: Math.ceil(total / parseInt(limit as string)) });
    } catch (error) {
        console.error('List companies error:', error);
        res.status(500).json({ error: 'Failed to fetch companies' });
    }
});

// Get single company
router.get('/companies/:id', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const company = await Company.findById(req.params.id);
        if (!company) {
            res.status(404).json({ error: 'Company not found' });
            return;
        }

        // Get stats
        const [recruiters, jobs, candidates] = await Promise.all([
            User.countDocuments({ company: company._id }),
            Job.countDocuments({ company: company._id }),
            Candidate.countDocuments({ job: { $in: await Job.find({ company: company._id }).distinct('_id') } })
        ]);

        res.json({
            company: {
                ...company.toObject(),
                stats: { recruiters, jobs, candidates }
            }
        });
    } catch (error) {
        console.error('Get company error:', error);
        res.status(500).json({ error: 'Failed to fetch company' });
    }
});

// Update company
router.put('/companies/:id', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { name, email, phone, subscriptionPlan, subscriptionType, subscriptionEndDate, maxJobs, maxRecruiters, maxCandidatesPerMonth, isActive } = req.body;

        const existingCompany = await Company.findById(req.params.id);
        if (!existingCompany) {
            res.status(404).json({ error: 'Company not found' });
            return;
        }

        const planChanged = subscriptionPlan !== undefined && subscriptionPlan !== existingCompany.subscriptionPlan;
        let planLimits: { maxJobs: number; maxRecruiters: number; maxCandidatesPerMonth: number; durationDays?: number } | null = null;

        if (planChanged) {
            const config = await SystemConfig.findOne({ key: 'main' });
            const planConfig = config?.subscriptionPlans?.find((p: any) => p.key === subscriptionPlan);
            if (planConfig) {
                planLimits = {
                    maxJobs: planConfig.maxJobs,
                    maxRecruiters: planConfig.maxRecruiters,
                    maxCandidatesPerMonth: planConfig.maxCandidatesPerMonth,
                    durationDays: planConfig.durationDays,
                };
            } else if (subscriptionPlan && PLAN_LIMITS[subscriptionPlan as keyof typeof PLAN_LIMITS]) {
                const fallback = PLAN_LIMITS[subscriptionPlan as keyof typeof PLAN_LIMITS];
                planLimits = {
                    maxJobs: fallback.maxJobs,
                    maxRecruiters: fallback.maxRecruiters,
                    maxCandidatesPerMonth: fallback.maxCandidatesPerMonth,
                    durationDays: fallback.durationDays,
                };
            }
        }

        const updateData: any = {};
        if (name !== undefined) updateData.name = name;
        if (email !== undefined) updateData.email = email;
        if (phone !== undefined) updateData.phone = phone;
        if (subscriptionPlan !== undefined) updateData.subscriptionPlan = subscriptionPlan;
        if (subscriptionType !== undefined) updateData.subscriptionType = subscriptionType;
        if (subscriptionEndDate !== undefined) updateData.subscriptionEndDate = subscriptionEndDate;
        if (planLimits) {
            updateData.maxJobs = planLimits.maxJobs;
            updateData.maxRecruiters = planLimits.maxRecruiters;
            updateData.maxCandidatesPerMonth = planLimits.maxCandidatesPerMonth;

            if (subscriptionEndDate === undefined && planLimits.durationDays) {
                updateData.subscriptionEndDate = new Date(Date.now() + planLimits.durationDays * 24 * 60 * 60 * 1000);
            }
        } else {
            if (maxJobs !== undefined) updateData.maxJobs = maxJobs;
            if (maxRecruiters !== undefined) updateData.maxRecruiters = maxRecruiters;
            if (maxCandidatesPerMonth !== undefined) updateData.maxCandidatesPerMonth = maxCandidatesPerMonth;
        }
        if (isActive !== undefined) updateData.isActive = isActive;

        const company = await Company.findByIdAndUpdate(
            req.params.id,
            { $set: updateData },
            { new: true }
        );

        if (!company) {
            res.status(404).json({ error: 'Company not found' });
            return;
        }

        res.json({ company, message: 'Company updated successfully' });
    } catch (error) {
        console.error('Update company error:', error);
        res.status(500).json({ error: 'Failed to update company' });
    }
});

// Create company with admin user
router.post('/companies',
    [
        body('companyName').trim().notEmpty().withMessage('Company name is required'),
        body('companyEmail').isEmail().normalizeEmail().withMessage('Valid company email is required'),
        body('adminName').trim().notEmpty().withMessage('Admin name is required'),
        body('adminEmail').isEmail().normalizeEmail().withMessage('Valid admin email is required'),
        body('adminPassword').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    ],
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                res.status(400).json({ errors: errors.array() });
                return;
            }

            const { companyName, companyEmail, companyPhone, adminName, adminEmail, adminPassword, subscriptionPlan } = req.body;

            // Check if company email already exists
            const existingCompany = await Company.findOne({ email: companyEmail });
            if (existingCompany) {
                res.status(400).json({ error: 'Company with this email already exists' });
                return;
            }

            // Check if admin email already exists
            const existingUser = await User.findOne({ email: adminEmail });
            if (existingUser) {
                res.status(400).json({ error: 'User with this email already exists' });
                return;
            }

            const planKey = subscriptionPlan || 'FREE_TRIAL';
            const config = await SystemConfig.findOne({ key: 'main' });
            const planConfig = config?.subscriptionPlans?.find((p: any) => p.key === planKey);
            const fallbackLimits = PLAN_LIMITS[planKey as keyof typeof PLAN_LIMITS] || PLAN_LIMITS.FREE_TRIAL;

            const maxJobs = planConfig?.maxJobs ?? fallbackLimits.maxJobs;
            const maxRecruiters = planConfig?.maxRecruiters ?? fallbackLimits.maxRecruiters;
            const maxCandidatesPerMonth = planConfig?.maxCandidatesPerMonth ?? fallbackLimits.maxCandidatesPerMonth;
            const durationDays = planConfig?.durationDays ?? fallbackLimits.durationDays;

            // Create company
            const company = new Company({
                name: companyName,
                email: companyEmail,
                phone: companyPhone,
                subscriptionPlan: planKey,
                subscriptionEndDate: new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000),
                maxJobs,
                maxRecruiters,
                maxCandidatesPerMonth,
                isActive: true
            });
            await company.save();

            // Create admin user with hashed password
            const bcrypt = require('bcryptjs');
            const hashedPassword = await bcrypt.hash(adminPassword, 10);

            const adminUser = new User({
                name: adminName,
                email: adminEmail,
                password: hashedPassword,
                role: 'ADMIN',
                company: company._id,
                isActive: true
            });
            await adminUser.save();

            res.status(201).json({
                company,
                adminUser: {
                    _id: adminUser._id,
                    name: adminUser.name,
                    email: adminUser.email,
                    role: adminUser.role
                },
                message: 'Company and admin user created successfully'
            });
        } catch (error) {
            console.error('Create company error:', error);
            res.status(500).json({ error: 'Failed to create company' });
        }
    }
);

// Toggle company status
router.patch('/companies/:id/toggle-status', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const company = await Company.findById(req.params.id);
        if (!company) {
            res.status(404).json({ error: 'Company not found' });
            return;
        }

        const newStatus = !company.isActive;
        await Company.findByIdAndUpdate(req.params.id, { isActive: newStatus });

        res.json({
            company: { _id: company._id, isActive: newStatus },
            message: `Company ${newStatus ? 'activated' : 'deactivated'} successfully`
        });
    } catch (error) {
        console.error('Toggle company status error:', error);
        res.status(500).json({ error: 'Failed to toggle company status' });
    }
});

// Delete company
router.delete('/companies/:id', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const company = await Company.findById(req.params.id);
        if (!company) {
            res.status(404).json({ error: 'Company not found' });
            return;
        }

        // Delete all related data
        const users = await User.find({ company: company._id });
        const jobs = await Job.find({ company: company._id });
        const jobIds = jobs.map(j => j._id);

        await Promise.all([
            User.deleteMany({ company: company._id }),
            Job.deleteMany({ company: company._id }),
            Candidate.deleteMany({ job: { $in: jobIds } }),
            Interview.deleteMany({ interviewer: { $in: users.map(u => u._id) } }),
            Company.findByIdAndDelete(company._id)
        ]);

        res.json({ message: 'Company and all related data deleted successfully' });
    } catch (error) {
        console.error('Delete company error:', error);
        res.status(500).json({ error: 'Failed to delete company' });
    }
});

// ============= SYSTEM CONFIG =============
// Get system configuration
router.get('/system-config', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { SystemConfig } = require('../models');
        let config = await SystemConfig.findOne({ key: 'main' });

        if (!config) {
            config = await SystemConfig.create({ key: 'main' });
        }

        res.json({ config });
    } catch (error) {
        console.error('Get system config error:', error);
        res.status(500).json({ error: 'Failed to fetch system configuration' });
    }
});

// Get available AI models
router.post('/ai/models', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { provider, apiKey } = req.body;

        if (!apiKey) {
            res.status(400).json({ error: 'API Key is required' });
            return;
        }

        if (provider === 'gemini') {
            const { listGeminiModels } = require('../services/gemini/models');
            const models = await listGeminiModels(apiKey);
            res.json({ models });
        } else {
            // Default static list for OpenAI for now
            res.json({
                models: [
                    { id: 'gpt-4o', displayName: 'GPT-4o' },
                    { id: 'gpt-4-turbo', displayName: 'GPT-4 Turbo' },
                    { id: 'gpt-3.5-turbo', displayName: 'GPT-3.5 Turbo' }
                ]
            });
        }
    } catch (error) {
        console.error('Fetch AI models error:', error);
        res.status(500).json({ error: 'Failed to fetch models' });
    }
});

// Update system configuration
router.put('/system-config', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { SystemConfig } = require('../models');
        const { platformName, supportEmail, defaultTrialDays, subscriptionPlans, aiProviders } = req.body;

        let config = await SystemConfig.findOne({ key: 'main' });

        if (!config) {
            config = new SystemConfig({ key: 'main' });
        }

        if (platformName !== undefined) config.platformName = platformName;
        if (supportEmail !== undefined) config.supportEmail = supportEmail;
        if (defaultTrialDays !== undefined) config.defaultTrialDays = defaultTrialDays;
        if (subscriptionPlans !== undefined) config.subscriptionPlans = subscriptionPlans;
        if (aiProviders !== undefined) config.aiProviders = aiProviders;
        config.updatedBy = req.user?._id;

        await config.save();

        res.json({ config, message: 'System configuration updated successfully' });
    } catch (error) {
        console.error('Update system config error:', error);
        res.status(500).json({ error: 'Failed to update system configuration' });
    }
});

// Update a single subscription plan
router.put('/system-config/plans/:planKey', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { SystemConfig } = require('../models');
        const { planKey } = req.params;
        const planUpdate = req.body;

        const config = await SystemConfig.findOne({ key: 'main' });
        if (!config) {
            res.status(404).json({ error: 'System config not found' });
            return;
        }

        const planIndex = config.subscriptionPlans.findIndex((p: any) => p.key === planKey);
        if (planIndex === -1) {
            res.status(404).json({ error: 'Plan not found' });
            return;
        }

        // Update specific plan fields
        Object.assign(config.subscriptionPlans[planIndex], planUpdate);
        config.updatedBy = req.user?._id;

        await config.save();

        res.json({
            plan: config.subscriptionPlans[planIndex],
            message: 'Subscription plan updated successfully'
        });
    } catch (error) {
        console.error('Update subscription plan error:', error);
        res.status(500).json({ error: 'Failed to update subscription plan' });
    }
});

export default router;

