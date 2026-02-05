import { Router, Response } from 'express';
import { body, validationResult, param, query } from 'express-validator';
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx';
import multer from 'multer';
import { Job, Company } from '../models';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { generateJobDescription, structureJD } from '../services/gemini/jdGenerator';
import { parseDocument } from '../services/parser';
import { logActivity } from '../utils/logger';

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

const router = Router();

// Apply auth middleware to all routes
router.use(authMiddleware);

const ensureJobLimit = async (req: AuthRequest, res: Response): Promise<boolean> => {
    try {
        const companyId = req.user?.company;
        if (!companyId) return true;

        const company = await Company.findById(companyId);
        if (!company) {
            res.status(404).json({ error: 'Company not found' });
            return false;
        }

        if (company.maxJobs === -1) return true;

        const currentJobs = await Job.countDocuments({ company: companyId });
        if (currentJobs >= company.maxJobs) {
            res.status(403).json({
                error: 'Job limit reached for your plan',
                limit: company.maxJobs,
                used: currentJobs,
            });
            return false;
        }

        return true;
    } catch (error) {
        console.error('Job limit check error:', error);
        res.status(500).json({ error: 'Failed to validate plan limits' });
        return false;
    }
};

// Get all jobs for company
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { status, search } = req.query;
        const companyId = req.user?.company;
        const isSuperAdmin = req.user?.role === 'SUPER_ADMIN';

        const filter: Record<string, unknown> = isSuperAdmin ? {} : { company: companyId };

        if (status) {
            filter.status = status;
        }

        if (search) {
            filter.$text = { $search: search as string };
        }

        const jobs = await Job.find(filter)
            .populate('createdBy', 'name email')
            .sort({ createdAt: -1 });

        res.json({ jobs });
    } catch (error) {
        console.error('Get jobs error:', error);
        res.status(500).json({ error: 'Failed to fetch jobs' });
    }
});

// Get single job
router.get('/:id', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const job = await Job.findOne({
            _id: req.params.id,
            company: req.user?.company,
        }).populate('createdBy', 'name email');

        if (!job) {
            res.status(404).json({ error: 'Job not found' });
            return;
        }

        res.json({ job });
    } catch (error) {
        console.error('Get job error:', error);
        res.status(500).json({ error: 'Failed to fetch job' });
    }
});

// Download job as .docx
router.get('/:id/download', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const job = await Job.findOne({
            _id: req.params.id,
            company: req.user?.company,
        });

        if (!job) {
            res.status(404).json({ error: 'Job not found' });
            return;
        }

        // Create Word document
        const doc = new Document({
            sections: [
                {
                    children: [
                        new Paragraph({
                            text: job.title,
                            heading: HeadingLevel.HEADING_1,
                            alignment: AlignmentType.CENTER,
                        }),
                        new Paragraph({
                            children: [
                                new TextRun({ text: `Industry: `, bold: true }),
                                new TextRun(job.industry),
                                new TextRun({ text: `  |  Seniority: `, bold: true }),
                                new TextRun(job.seniority),
                            ],
                            spacing: { after: 200 },
                        }),
                        ...(job.location ? [new Paragraph({
                            children: [
                                new TextRun({ text: `Location: `, bold: true }),
                                new TextRun(job.location),
                            ],
                            spacing: { after: 200 },
                        })] : []),
                        ...(job.salaryRange ? [new Paragraph({
                            children: [
                                new TextRun({ text: `Salary Range: `, bold: true }),
                                new TextRun(job.salaryRange),
                            ],
                            spacing: { after: 400 },
                        })] : []),
                        new Paragraph({
                            text: 'Job Description',
                            heading: HeadingLevel.HEADING_2,
                        }),
                        ...job.description.split('\n').map((line: string) =>
                            new Paragraph({ text: line, spacing: { after: 100 } })
                        ),
                        ...(job.requirements?.skills?.length ? [
                            new Paragraph({
                                text: 'Required Skills',
                                heading: HeadingLevel.HEADING_2,
                                spacing: { before: 400 },
                            }),
                            ...job.requirements.skills.map((skill: string) =>
                                new Paragraph({ text: `• ${skill}`, spacing: { after: 50 } })
                            ),
                        ] : []),
                        ...(job.requirements?.experience?.length ? [
                            new Paragraph({
                                text: 'Experience Required',
                                heading: HeadingLevel.HEADING_2,
                                spacing: { before: 400 },
                            }),
                            ...job.requirements.experience.map((exp: string) =>
                                new Paragraph({ text: `• ${exp}`, spacing: { after: 50 } })
                            ),
                        ] : []),
                    ],
                },
            ],
        });

        const buffer = await Packer.toBuffer(doc);

        const filename = `${job.title.replace(/[^a-zA-Z0-9]/g, '_')}_JD.docx`;
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.send(buffer);
    } catch (error) {
        console.error('Download JD error:', error);
        res.status(500).json({ error: 'Failed to download job description' });
    }
});

// Create job manually
router.post(
    '/',
    [
        body('title').trim().notEmpty(),
        body('description').trim().notEmpty(),
        body('industry').trim().notEmpty(),
        body('seniority').trim().notEmpty(),
    ],
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                res.status(400).json({ errors: errors.array() });
                return;
            }

            const canCreate = await ensureJobLimit(req, res);
            if (!canCreate) return;

            const job = new Job({
                ...req.body,
                company: req.user?.company,
                createdBy: req.user?._id,
            });

            await job.save();

            // Log activity
            await logActivity(
                req.user!._id,
                req.user!.company,
                'CREATE_JOB',
                'Job',
                job._id.toString(),
                `Created new job: ${req.body.title}`
            );

            res.status(201).json({ job });
        } catch (error) {
            console.error('Create job error:', error);
            res.status(500).json({ error: 'Failed to create job' });
        }
    }
);

// Generate JD with AI
router.post(
    '/generate-jd',
    [
        body('role').trim().notEmpty(),
        body('industry').trim().notEmpty(),
        body('seniority').trim().notEmpty(),
        body('orgType').optional().trim(),
        body('orgStructure').optional().trim(),
        body('orgSize').optional().trim(),
        body('usageType').optional().trim(),
        body('employmentType').optional().trim(),
        body('location').optional().trim(),
    ],
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                res.status(400).json({ errors: errors.array() });
                return;
            }

            const canCreate = await ensureJobLimit(req, res);
            if (!canCreate) return;

            const { role, industry, seniority, orgType, orgStructure, orgSize, usageType, employmentType, location } = req.body;

            let generatedJD;
            let usedFallback = false;

            try {
                generatedJD = await generateJobDescription({
                    role,
                    industry,
                    seniority,
                    orgType,
                    orgStructure,
                    orgSize,
                    usageType,
                    employmentType,
                    location,
                });
            } catch (aiError: any) {
                console.warn('AI generation failed, using fallback template:', aiError.message);
                usedFallback = true;

                // Fallback template when AI is unavailable
                generatedJD = {
                    description: `We are looking for a talented ${role} to join our ${industry} team. This is a ${seniority} level position${location ? ` based in ${location}` : ''}.

As a ${role}, you will play a key role in driving our company's success. We're looking for someone who is passionate about their work and ready to contribute to a dynamic team environment.

This position offers competitive compensation, professional growth opportunities, and a collaborative work culture.`,
                    requirements: [
                        `Proven experience as a ${role} or similar position`,
                        `Strong understanding of ${industry} industry`,
                        `Excellent communication and interpersonal skills`,
                        `Problem-solving abilities and attention to detail`,
                        `Ability to work independently and as part of a team`,
                        `${seniority === 'Senior' ? '5+ years' : seniority === 'Mid' ? '2-4 years' : '0-2 years'} of relevant experience`
                    ],
                    benefits: [
                        'Competitive salary package',
                        'Professional development opportunities',
                        'Flexible work environment',
                        'Health and wellness benefits'
                    ],
                    skills: [role, industry, 'Communication', 'Teamwork', 'Problem Solving']
                };
            }

            // Create job with generated JD
            const job = new Job({
                title: role,
                description: generatedJD.description,
                industry,
                seniority,
                location,
                employmentType,
                orgSize,
                orgStructure,
                usageType,
                requirements: generatedJD.requirements,
                status: 'DRAFT',
                company: req.user?.company,
                createdBy: req.user?._id,
            });

            await job.save();

            // Log activity
            await logActivity(
                req.user!._id,
                req.user!.company,
                'CREATE_JOB',
                'Job',
                job._id.toString(),
                `${usedFallback ? 'Manual template' : 'AI Generated'} job: ${role}`
            );

            res.status(201).json({
                job,
                generatedContent: generatedJD,
                usedFallback,
                message: usedFallback ? 'Job created with template (AI quota exceeded). You can edit the description manually.' : 'Job created with AI-generated description'
            });
        } catch (error) {
            console.error('Generate JD error:', error);
            res.status(500).json({ error: 'Failed to generate job description' });
        }
    }
);

// Upload and Parse JD from file
router.post(
    '/upload-jd',
    upload.single('file'),
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const canCreate = await ensureJobLimit(req, res);
            if (!canCreate) return;

            if (!req.file) {
                res.status(400).json({ error: 'No file uploaded' });
                return;
            }

            const parsedText = await parseDocument(req.file.buffer, req.file.mimetype);

            // Use AI to extract structured info
            let structured = {
                title: req.file.originalname.replace(/\.[^/.]+$/, ""),
                industry: 'Other',
                seniority: 'Mid-level',
                requirements: { education: [], experience: [], skills: [], certifications: [] }
            };

            try {
                const aiRes = await structureJD(parsedText);
                structured = { ...structured, ...aiRes };
            } catch (aiErr) {
                console.warn('AI structuring failed for JD, using defaults');
            }

            // Create a draft job with the parsed and structured data
            const job = new Job({
                title: structured.title,
                description: parsedText,
                industry: structured.industry,
                seniority: structured.seniority,
                requirements: structured.requirements,
                status: 'DRAFT',
                company: req.user?.company,
                createdBy: req.user?._id,
            });

            await job.save();

            res.status(201).json({
                job,
                parsedText,
                structured,
                message: 'Job description parsed and structured as draft'
            });
        } catch (error: any) {
            console.error('JD Upload error:', error);
            res.status(500).json({ error: error.message || 'Failed to parse job description' });
        }
    }
);

// Update job
router.put(
    '/:id',
    param('id').isMongoId(),
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const job = await Job.findOneAndUpdate(
                { _id: req.params.id, company: req.user?.company },
                { $set: req.body },
                { new: true, runValidators: true }
            );

            if (!job) {
                res.status(404).json({ error: 'Job not found' });
                return;
            }

            res.json({ job });
        } catch (error) {
            console.error('Update job error:', error);
            res.status(500).json({ error: 'Failed to update job' });
        }
    }
);

// Delete job
router.delete('/:id', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const job = await Job.findOneAndDelete({
            _id: req.params.id,
            company: req.user?.company,
        });

        if (!job) {
            res.status(404).json({ error: 'Job not found' });
            return;
        }

        res.json({ message: 'Job deleted successfully' });
    } catch (error) {
        console.error('Delete job error:', error);
        res.status(500).json({ error: 'Failed to delete job' });
    }
});

export default router;
