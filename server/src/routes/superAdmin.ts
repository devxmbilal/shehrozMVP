import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { AuthRequest, authMiddleware, superAdminOnly } from '../middleware/auth';
import { Company, User, Job, Candidate, Interview } from '../models';
import { PLAN_LIMITS } from '../models/Company';

const router = Router();

// All routes require SUPER_ADMIN
router.use(authMiddleware, superAdminOnly);

// ==================== DASHBOARD STATS ====================

// GET /api/super-admin/dashboard - Get platform-wide stats
router.get('/dashboard', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const [
            totalCompanies,
            activeCompanies,
            totalUsers,
            totalJobs,
            totalCandidates,
            totalInterviews,
            companiesByPlan,
            recentCompanies,
        ] = await Promise.all([
            Company.countDocuments(),
            Company.countDocuments({ isActive: true, subscriptionEndDate: { $gte: new Date() } }),
            User.countDocuments({ role: { $ne: 'SUPER_ADMIN' } }),
            Job.countDocuments(),
            Candidate.countDocuments(),
            Interview.countDocuments(),
            Company.aggregate([
                { $group: { _id: '$subscriptionPlan', count: { $sum: 1 } } },
            ]),
            Company.find().sort({ createdAt: -1 }).limit(5).select('name email subscriptionPlan isActive createdAt'),
        ]);

        // Calculate MRR (Monthly Recurring Revenue) - placeholder pricing
        const planPricing = {
            FREE_TRIAL: 0,
            STARTER: 49,
            PRO: 149,
            ENTERPRISE: 499,
        };

        let mrr = 0;
        for (const plan of companiesByPlan) {
            mrr += (planPricing[plan._id as keyof typeof planPricing] || 0) * plan.count;
        }

        res.json({
            stats: {
                companies: {
                    total: totalCompanies,
                    active: activeCompanies,
                    inactive: totalCompanies - activeCompanies,
                },
                users: totalUsers,
                jobs: totalJobs,
                candidates: totalCandidates,
                interviews: totalInterviews,
                mrr,
                companiesByPlan: companiesByPlan.reduce((acc, item) => {
                    acc[item._id] = item.count;
                    return acc;
                }, {} as Record<string, number>),
            },
            recentCompanies,
        });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// ==================== COMPANY MANAGEMENT ====================

// GET /api/super-admin/companies - List all companies
router.get('/companies', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { status, plan, search, page = 1, limit = 20 } = req.query;

        const query: any = {};

        if (status === 'active') {
            query.isActive = true;
            query.subscriptionEndDate = { $gte: new Date() };
        } else if (status === 'inactive') {
            query.$or = [
                { isActive: false },
                { subscriptionEndDate: { $lt: new Date() } },
            ];
        }

        if (plan) {
            query.subscriptionPlan = plan;
        }

        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
            ];
        }

        const skip = (Number(page) - 1) * Number(limit);

        const [companies, total] = await Promise.all([
            Company.find(query)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(Number(limit)),
            Company.countDocuments(query),
        ]);

        // Get additional stats for each company
        const companiesWithStats = await Promise.all(
            companies.map(async (company) => {
                const [jobCount, recruiterCount, candidateCount] = await Promise.all([
                    Job.countDocuments({ company: company._id }),
                    User.countDocuments({ company: company._id, role: { $in: ['ADMIN', 'HR'] } }),
                    Candidate.countDocuments({ company: company._id }),
                ]);

                return {
                    ...company.toObject(),
                    stats: {
                        jobs: jobCount,
                        recruiters: recruiterCount,
                        candidates: candidateCount,
                    },
                };
            })
        );

        res.json({
            companies: companiesWithStats,
            pagination: {
                page: Number(page),
                limit: Number(limit),
                total,
                pages: Math.ceil(total / Number(limit)),
            },
        });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// GET /api/super-admin/companies/:id - Get single company details
router.get('/companies/:id', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const company = await Company.findById(req.params.id);

        if (!company) {
            res.status(404).json({ error: 'Company not found' });
            return;
        }

        // Get detailed stats
        const [
            jobs,
            recruiters,
            candidates,
            interviews,
            adminUser,
        ] = await Promise.all([
            Job.find({ company: company._id }).select('title status createdAt'),
            User.find({ company: company._id, role: { $in: ['ADMIN', 'HR'] } }).select('name email role isActive lastLoginAt'),
            Candidate.countDocuments({ company: company._id }),
            Interview.countDocuments({ company: company._id }),
            User.findOne({ company: company._id, role: 'ADMIN' }).select('name email'),
        ]);

        res.json({
            company,
            adminUser,
            stats: {
                totalJobs: jobs.length,
                activeJobs: jobs.filter(j => j.status === 'ACTIVE').length,
                recruiters: recruiters.length,
                candidates,
                interviews,
            },
            jobs,
            recruiters,
        });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// POST /api/super-admin/companies - Create new company with admin user
router.post('/companies', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const {
            companyName,
            companyEmail,
            companyPhone,
            adminName,
            adminEmail,
            adminPassword,
            subscriptionPlan = 'FREE_TRIAL',
        } = req.body;

        // Check if company email exists
        const existingCompany = await Company.findOne({ email: companyEmail });
        if (existingCompany) {
            res.status(400).json({ error: 'Company with this email already exists' });
            return;
        }

        // Check if admin email exists
        const existingUser = await User.findOne({ email: adminEmail });
        if (existingUser) {
            res.status(400).json({ error: 'User with this email already exists' });
            return;
        }

        // Get plan limits
        const limits = PLAN_LIMITS[subscriptionPlan as keyof typeof PLAN_LIMITS];
        const subscriptionEndDate = new Date();
        subscriptionEndDate.setDate(subscriptionEndDate.getDate() + limits.durationDays);

        // Create company
        const company = await Company.create({
            name: companyName,
            email: companyEmail,
            phone: companyPhone,
            subscriptionPlan,
            subscriptionEndDate,
            maxJobs: limits.maxJobs,
            maxRecruiters: limits.maxRecruiters,
            maxCandidatesPerMonth: limits.maxCandidatesPerMonth,
        });

        // Create admin user
        const hashedPassword = await bcrypt.hash(adminPassword, 10);
        const adminUser = await User.create({
            name: adminName,
            email: adminEmail,
            password: hashedPassword,
            role: 'ADMIN',
            company: company._id,
            createdBy: req.user!._id,
        });

        // Update company recruiter count
        company.currentRecruiterCount = 1;
        await company.save();

        res.status(201).json({
            message: 'Company and admin user created successfully',
            company,
            adminUser: {
                _id: adminUser._id,
                name: adminUser.name,
                email: adminUser.email,
                role: adminUser.role,
            },
        });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// PUT /api/super-admin/companies/:id - Update company
router.put('/companies/:id', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const {
            name,
            email,
            phone,
            subscriptionPlan,
            subscriptionType,
            subscriptionEndDate,
            isActive,
        } = req.body;

        const company = await Company.findById(req.params.id);

        if (!company) {
            res.status(404).json({ error: 'Company not found' });
            return;
        }

        // Update basic fields
        if (name) company.name = name;
        if (email) company.email = email;
        if (phone) company.phone = phone;
        if (isActive !== undefined) company.isActive = isActive;
        if (subscriptionType) company.subscriptionType = subscriptionType;
        if (subscriptionEndDate) company.subscriptionEndDate = new Date(subscriptionEndDate);

        // Update plan and limits if plan changed
        if (subscriptionPlan && subscriptionPlan !== company.subscriptionPlan) {
            const limits = PLAN_LIMITS[subscriptionPlan as keyof typeof PLAN_LIMITS];
            company.subscriptionPlan = subscriptionPlan;
            company.maxJobs = limits.maxJobs;
            company.maxRecruiters = limits.maxRecruiters;
            company.maxCandidatesPerMonth = limits.maxCandidatesPerMonth;
        }

        await company.save();

        res.json({ message: 'Company updated successfully', company });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE /api/super-admin/companies/:id - Delete company (soft delete)
router.delete('/companies/:id', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const company = await Company.findById(req.params.id);

        if (!company) {
            res.status(404).json({ error: 'Company not found' });
            return;
        }

        // Soft delete - just deactivate
        company.isActive = false;
        await company.save();

        // Deactivate all users under this company
        await User.updateMany({ company: company._id }, { isActive: false });

        res.json({ message: 'Company deactivated successfully' });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// POST /api/super-admin/companies/:id/extend - Extend subscription
router.post('/companies/:id/extend', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { days } = req.body;

        const company = await Company.findById(req.params.id);

        if (!company) {
            res.status(404).json({ error: 'Company not found' });
            return;
        }

        const currentEnd = company.subscriptionEndDate > new Date()
            ? company.subscriptionEndDate
            : new Date();

        company.subscriptionEndDate = new Date(currentEnd.getTime() + days * 24 * 60 * 60 * 1000);
        company.isActive = true;
        await company.save();

        res.json({
            message: `Subscription extended by ${days} days`,
            newEndDate: company.subscriptionEndDate,
        });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// ==================== USER MANAGEMENT ====================

// GET /api/super-admin/users - List all users across platform
router.get('/users', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { role, company, search, page = 1, limit = 20 } = req.query;

        const query: any = { role: { $ne: 'SUPER_ADMIN' } };

        if (role) query.role = role;
        if (company) query.company = company;

        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
            ];
        }

        const skip = (Number(page) - 1) * Number(limit);

        const [users, total] = await Promise.all([
            User.find(query)
                .populate('company', 'name')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(Number(limit))
                .select('-password'),
            User.countDocuments(query),
        ]);

        res.json({
            users,
            pagination: {
                page: Number(page),
                limit: Number(limit),
                total,
                pages: Math.ceil(total / Number(limit)),
            },
        });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// ==================== ANALYTICS ====================

// GET /api/super-admin/analytics - Platform analytics
router.get('/analytics', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const [
            newCompaniesThisMonth,
            newUsersThisMonth,
            newJobsThisMonth,
            newCandidatesThisMonth,
            companiesOverTime,
        ] = await Promise.all([
            Company.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
            User.countDocuments({ createdAt: { $gte: thirtyDaysAgo }, role: { $ne: 'SUPER_ADMIN' } }),
            Job.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
            Candidate.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
            Company.aggregate([
                {
                    $match: { createdAt: { $gte: thirtyDaysAgo } },
                },
                {
                    $group: {
                        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                        count: { $sum: 1 },
                    },
                },
                { $sort: { _id: 1 } },
            ]),
        ]);

        res.json({
            thisMonth: {
                newCompanies: newCompaniesThisMonth,
                newUsers: newUsersThisMonth,
                newJobs: newJobsThisMonth,
                newCandidates: newCandidatesThisMonth,
            },
            trends: {
                companiesOverTime,
            },
        });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
