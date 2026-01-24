import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import nodemailer from 'nodemailer';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { Job } from '../models';

const router = Router();

// Create reusable transporter
const createTransporter = () => {
    return nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: false,
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
    });
};

// Send JD via email
router.post(
    '/send-jd',
    authMiddleware,
    [
        body('jobId').isMongoId(),
        body('recipients').isArray().notEmpty(),
        body('recipients.*').isEmail(),
        body('message').optional().trim(),
    ],
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                res.status(400).json({ errors: errors.array() });
                return;
            }

            const { jobId, recipients, message } = req.body;

            // Find the job
            const job = await Job.findOne({
                _id: jobId,
                company: req.user?.company,
            });

            if (!job) {
                res.status(404).json({ error: 'Job not found' });
                return;
            }

            // Check if SMTP is configured
            if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
                res.status(500).json({
                    error: 'Email not configured. Please set SMTP_USER and SMTP_PASS environment variables.'
                });
                return;
            }

            const transporter = createTransporter();
            const publicUrl = `${process.env.CLIENT_URL}/jobs/view/${job._id}`;

            // Build email HTML
            const htmlContent = `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h1 style="color: #3B82F6;">${job.title}</h1>
                    <p style="color: #666;">
                        <strong>Industry:</strong> ${job.industry} | 
                        <strong>Level:</strong> ${job.seniority}
                        ${job.location ? ` | <strong>Location:</strong> ${job.location}` : ''}
                    </p>
                    ${message ? `<p style="background: #f5f5f5; padding: 15px; border-radius: 8px;">${message}</p>` : ''}
                    <h2 style="color: #333; margin-top: 20px;">Job Description</h2>
                    <div style="white-space: pre-line; color: #444; line-height: 1.6;">
                        ${job.description}
                    </div>
                    ${job.requirements?.skills?.length ? `
                        <h3 style="color: #333; margin-top: 20px;">Required Skills</h3>
                        <ul>
                            ${job.requirements.skills.map((s: string) => `<li>${s}</li>`).join('')}
                        </ul>
                    ` : ''}
                    <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
                        <a href="${publicUrl}" style="background: #3B82F6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
                            View Full Job Posting
                        </a>
                    </div>
                    <p style="color: #999; font-size: 12px; margin-top: 30px;">
                        Sent via SAHROS - Smart AI HR Operating System
                    </p>
                </div>
            `;

            // Send email to all recipients
            await transporter.sendMail({
                from: process.env.SMTP_FROM || `SAHROS <${process.env.SMTP_USER}>`,
                to: recipients.join(', '),
                subject: `Job Opportunity: ${job.title}`,
                html: htmlContent,
            });

            res.json({ message: 'Email sent successfully', recipients });
        } catch (error) {
            console.error('Send email error:', error);
            res.status(500).json({ error: 'Failed to send email' });
        }
    }
);

export default router;
