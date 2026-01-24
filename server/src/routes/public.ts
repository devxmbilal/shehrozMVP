import { Router, Response, Request } from 'express';
import { param } from 'express-validator';
import { Job, Company } from '../models';

const router = Router();

// Public JD view - no auth required
router.get('/jobs/:id', param('id').isMongoId(), async (req: Request, res: Response): Promise<void> => {
    try {
        const job = await Job.findById(req.params.id)
            .select('title description industry seniority location salaryRange requirements status company')
            .populate('company', 'name');

        if (!job) {
            res.status(404).json({ error: 'Job not found' });
            return;
        }

        // Only show active jobs publicly
        if (job.status !== 'ACTIVE') {
            res.status(404).json({ error: 'Job is not available' });
            return;
        }

        res.json({ job });
    } catch (error) {
        console.error('Public job error:', error);
        res.status(500).json({ error: 'Failed to fetch job' });
    }
});

export default router;
