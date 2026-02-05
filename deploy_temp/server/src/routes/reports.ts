import { Router, Response } from 'express';
import { param } from 'express-validator';
import { Job, Candidate, Interview } from '../models';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// Summary report
router.get('/summary', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const companyId = req.user?.company;
        const isSuperAdmin = req.user?.role === 'SUPER_ADMIN';

        const jobFilter: any = isSuperAdmin ? {} : { company: companyId };

        // Get job stats
        const [totalJobs, activeJobs] = await Promise.all([
            Job.countDocuments(jobFilter),
            Job.countDocuments({ ...jobFilter, status: 'ACTIVE' }),
        ]);

        // Get all job IDs
        const jobs = await Job.find(jobFilter).select('_id');
        const jobIds = jobs.map((j) => j._id);

        // Get candidate stats
        const candidateStats = await Candidate.aggregate([
            { $match: { job: { $in: jobIds } } },
            {
                $group: {
                    _id: '$stage',
                    count: { $sum: 1 },
                },
            },
        ]);

        const candidatesByStage = candidateStats.reduce(
            (acc, { _id, count }) => {
                acc[_id] = count;
                return acc;
            },
            {} as Record<string, number>
        );

        const totalCandidates = Object.values(candidatesByStage).reduce((a: number, b: number) => a + b, 0);

        // Get interview stats
        const interviewFilter: any = isSuperAdmin ? {} : { interviewer: req.user?._id };
        const [scheduledInterviews, completedInterviews] = await Promise.all([
            Interview.countDocuments({ ...interviewFilter, status: 'SCHEDULED' }),
            Interview.countDocuments({ ...interviewFilter, status: 'COMPLETED' }),
        ]);

        res.json({
            summary: {
                jobs: {
                    total: totalJobs,
                    active: activeJobs,
                },
                candidates: {
                    total: totalCandidates,
                    byStage: candidatesByStage,
                },
                interviews: {
                    scheduled: scheduledInterviews,
                    completed: completedInterviews,
                },
            },
        });
    } catch (error) {
        console.error('Summary report error:', error);
        res.status(500).json({ error: 'Failed to generate summary report' });
    }
});

// Detailed job report
router.get('/detailed/:jobId', param('jobId').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const job = await Job.findOne({
            _id: req.params.jobId,
            company: req.user?.company,
        });

        if (!job) {
            res.status(404).json({ error: 'Job not found' });
            return;
        }

        // Get candidates for this job
        const candidates = await Candidate.find({ job: job._id })
            .select('name email compatibilityScore stage executiveSummary redFlags')
            .sort({ compatibilityScore: -1 });

        // Get candidate stats
        const stats = {
            total: candidates.length,
            avgScore: candidates.length > 0
                ? Math.round(candidates.reduce((sum, c) => sum + (c.compatibilityScore || 0), 0) / candidates.length)
                : 0,
            byStage: candidates.reduce((acc, c) => {
                acc[c.stage] = (acc[c.stage] || 0) + 1;
                return acc;
            }, {} as Record<string, number>),
        };

        // Get interviews for candidates
        const candidateIds = candidates.map((c) => c._id);
        const interviews = await Interview.find({ candidate: { $in: candidateIds } })
            .select('candidate status overallScore completedAt')
            .populate('interviewer', 'name');

        res.json({
            job: {
                id: job._id,
                title: job.title,
                status: job.status,
                createdAt: job.createdAt,
            },
            stats,
            candidates,
            interviews,
        });
    } catch (error) {
        console.error('Detailed report error:', error);
        res.status(500).json({ error: 'Failed to generate detailed report' });
    }
});

export default router;
