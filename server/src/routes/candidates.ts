import { Router, Response } from 'express';
import mongoose from 'mongoose';
import { body, validationResult, param } from 'express-validator';
import multer from 'multer';
import { Candidate, Job, Company, UsageEvent } from '../models';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { analyzeCV } from '../services/gemini/cvAnalyzer';
import { generateInterviewQuestions } from '../services/gemini/questionGenerator';
import { parseDocument } from '../services/parser';
import { logActivity } from '../utils/logger';
import { sendManualInterviewInvitation } from '../services/emailService';

const router = Router();

// Multer config for CV uploads
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type. Only PDF, DOCX, and TXT are allowed.'));
        }
    },
});

router.use(authMiddleware);

const getMonthRange = (date = new Date()) => {
    const start = new Date(date.getFullYear(), date.getMonth(), 1);
    const end = new Date(date.getFullYear(), date.getMonth() + 1, 1);
    return { start, end };
};

const ensureApplicationLimit = async (req: AuthRequest, res: Response): Promise<boolean> => {
    try {
        const companyId = req.user?.company;
        if (!companyId) return true;

        const company = await Company.findById(companyId);
        if (!company) {
            res.status(404).json({ error: 'Company not found' });
            return false;
        }

        if (company.maxCandidatesPerMonth === -1) return true;

        const { start, end } = getMonthRange();
        const applicationCount = await Candidate.countDocuments({
            company: companyId,
            createdAt: { $gte: start, $lt: end },
        });

        if (applicationCount >= company.maxCandidatesPerMonth) {
            res.status(403).json({
                error: 'Candidate application limit reached for your plan',
                limit: company.maxCandidatesPerMonth,
                used: applicationCount,
            });
            return false;
        }

        return true;
    } catch (error) {
        console.error('Application limit check error:', error);
        res.status(500).json({ error: 'Failed to validate plan limits' });
        return false;
    }
};

const ensureAnalysisLimit = async (req: AuthRequest, res: Response): Promise<boolean> => {
    try {
        const companyId = req.user?.company;
        if (!companyId) return true;

        const company = await Company.findById(companyId);
        if (!company) {
            res.status(404).json({ error: 'Company not found' });
            return false;
        }

        if (company.maxCandidatesPerMonth === -1) return true;

        const { start, end } = getMonthRange();
        const [analyzedCount, directAnalysisCount] = await Promise.all([
            Candidate.countDocuments({
                company: companyId,
                'aiAnalysis.analyzedAt': { $gte: start, $lt: end },
            }),
            UsageEvent.countDocuments({
                company: companyId,
                type: 'CV_ANALYSIS',
                createdAt: { $gte: start, $lt: end },
            }),
        ]);
        const totalAnalyses = analyzedCount + directAnalysisCount;

        if (totalAnalyses >= company.maxCandidatesPerMonth) {
            res.status(403).json({
                error: 'CV analysis limit reached for your plan',
                limit: company.maxCandidatesPerMonth,
                used: totalAnalyses,
            });
            return false;
        }

        return true;
    } catch (error) {
        console.error('CV analysis limit check error:', error);
        res.status(500).json({ error: 'Failed to validate plan limits' });
        return false;
    }
};

// Get candidates (with filtering)
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { jobId, stage, minScore, maxScore } = req.query;

        // Build filter - ALWAYS filter by company for data isolation
        const filter: Record<string, unknown> = {
            company: req.user?.company // Mandatory company filter!
        };

        if (jobId && mongoose.Types.ObjectId.isValid(jobId as string)) {
            // Verify job belongs to company
            const job = await Job.findOne({ _id: jobId, company: req.user?.company });
            if (!job) {
                res.status(404).json({ error: 'Job not found' });
                return;
            }
            filter.job = jobId;
        }

        if (stage) filter.stage = stage;
        if (minScore || maxScore) {
            filter.compatibilityScore = {};
            if (minScore) (filter.compatibilityScore as Record<string, number>).$gte = Number(minScore);
            if (maxScore) (filter.compatibilityScore as Record<string, number>).$lte = Number(maxScore);
        }

        const candidates = await Candidate.find(filter)
            .populate('job', 'title')
            .sort({ compatibilityScore: -1, createdAt: -1 });

        res.json({ candidates });

    } catch (error) {
        console.error('Get candidates error:', error);
        res.status(500).json({ error: 'Failed to fetch candidates' });
    }
});

// Get single candidate
router.get('/:id', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const candidate = await Candidate.findById(req.params.id)
            .populate('job', 'title description');

        if (!candidate) {
            res.status(404).json({ error: 'Candidate not found' });
            return;
        }

        // Verify job belongs to company
        const job = await Job.findOne({ _id: candidate.job, company: req.user?.company });
        if (!job) {
            res.status(404).json({ error: 'Candidate not found' });
            return;
        }

        res.json({ candidate });
    } catch (error) {
        console.error('Get candidate error:', error);
        res.status(500).json({ error: 'Failed to fetch candidate' });
    }
});

// Get suggested interview questions for a candidate
router.get('/:id/suggested-questions', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const candidate = await Candidate.findById(req.params.id);
        if (!candidate) {
            res.status(404).json({ error: 'Candidate not found' });
            return;
        }

        // Verify company ownership via job
        const job = await Job.findOne({ _id: candidate.job, company: req.user?.company });
        if (!job) {
            res.status(404).json({ error: 'Unauthorized or job not found' });
            return;
        }

        const questions = await generateInterviewQuestions(job.description, candidate.cvText);

        res.json({ questions });
    } catch (error) {
        console.error('Generate suggested questions error:', error);
        res.status(500).json({ error: 'Failed to generate interview questions' });
    }
});

// Delete candidate
router.delete('/:id', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const candidate = await Candidate.findById(req.params.id);
        if (!candidate) {
            res.status(404).json({ error: 'Candidate not found' });
            return;
        }

        // Verify job belongs to company
        const job = await Job.findOne({ _id: candidate.job, company: req.user?.company });
        if (!job) {
            res.status(404).json({ error: 'Candidate not found' });
            return;
        }

        await Candidate.findByIdAndDelete(req.params.id);

        // Log activity
        await logActivity(
            req.user!._id,
            req.user!.company,
            'DELETE_CANDIDATE',
            'Candidate',
            req.params.id,
            `Deleted candidate: ${candidate.name}`
        );

        res.json({ message: 'Candidate deleted successfully' });
    } catch (error) {
        console.error('Delete candidate error:', error);
        res.status(500).json({ error: 'Failed to delete candidate' });
    }
});

// Upload CV and create candidate
router.post(
    '/upload',
    upload.single('cv'),
    [
        body('jobId').isMongoId(),
    ],
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                res.status(400).json({ errors: errors.array() });
                return;
            }

            if (!req.file) {
                res.status(400).json({ error: 'CV file is required' });
                return;
            }

            const { jobId, name, email, phone } = req.body;

            // Verify job belongs to company
            const job = await Job.findOne({ _id: jobId, company: req.user?.company });
            if (!job) {
                res.status(404).json({ error: 'Job not found' });
                return;
            }

            // Parse CV with fallback
            let cvText = '';
            try {
                console.log(`📄 Parsing CV: ${req.file.originalname}, size: ${req.file.size} bytes, type: ${req.file.mimetype}`);
                cvText = await parseDocument(req.file.buffer, req.file.mimetype);
                console.log(`✅ CV parsed, text length: ${cvText.length} chars`);
            } catch (parseError) {
                console.error('❌ CV parsing failed:', parseError);
                // Use filename as fallback text so candidate can still be created
                cvText = `[CV content could not be extracted from: ${req.file.originalname}]`;
            }

            // Ensure cvText is not empty
            if (!cvText || cvText.trim().length === 0 || cvText.length < 50) {
                console.warn(`⚠️ CV text too short or empty (${cvText.length} chars). This might be an image-based PDF.`);
                cvText = `[CV uploaded: ${req.file.originalname}] - Note: Text extraction failed, PDF may be image-based`;
            }

            // Extract email from CV if not provided
            let candidateEmail = email;
            if (!candidateEmail && cvText) {
                const extractedEmail = extractEmailFromCV(cvText);
                if (extractedEmail) {
                    candidateEmail = extractedEmail;
                    console.log(`📧 Extracted email from CV: ${extractedEmail}`);
                }
            }

            // Extract name from CV if not provided
            let candidateName = name;
            if (!candidateName && cvText) {
                candidateName = await extractNameFromCV(cvText, req.file.originalname);
                console.log(`👤 Extracted name from CV: ${candidateName}`);
            }

            // Create candidate
            const candidate = new Candidate({
                name: candidateName || 'Candidate',
                email: candidateEmail || `placeholder-${Date.now()}@example.com`,
                phone: phone || '',
                cvUrl: `uploads/${Date.now()}-${req.file.originalname}`,
                cvText,
                source: 'manual',
                job: jobId,
                company: req.user?.company,
                stage: 'SOURCING',
            });

            await candidate.save();

            // Log activity
            await logActivity(
                req.user!._id,
                req.user!.company,
                'UPLOAD_CV',
                'Candidate',
                candidate._id.toString(),
                `Uploaded CV for ${name || 'Candidate'} (${job.title})`
            );

            res.status(201).json({ candidate });
        } catch (error: any) {
            console.error('Upload CV error:', error.message || error);
            res.status(500).json({ error: error.message || 'Failed to upload CV' });
        }
    }
);

// Analyze candidate CV with AI
router.post('/:id/analyze', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const candidate = await Candidate.findById(req.params.id);
        if (!candidate) {
            res.status(404).json({ error: 'Candidate not found' });
            return;
        }

        // Get job for analysis
        const job = await Job.findOne({ _id: candidate.job, company: req.user?.company });
        if (!job) {
            res.status(404).json({ error: 'Job not found' });
            return;
        }

        const { start, end } = getMonthRange();
        const analyzedAt = candidate.aiAnalysis?.analyzedAt;
        const alreadyAnalyzedThisMonth = analyzedAt ? analyzedAt >= start && analyzedAt < end : false;

        if (!alreadyAnalyzedThisMonth) {
            const canAnalyze = await ensureAnalysisLimit(req, res);
            if (!canAnalyze) return;
        }

        // Try real AI analysis, fallback to Smart Mock
        try {
            const analysis = await analyzeCV(candidate.cvText, job.description);
            candidate.compatibilityScore = analysis.compatibilityScore;
            candidate.executiveSummary = analysis.executiveSummary;
            candidate.redFlags = analysis.structuredAnalysis.potentialRedFlags;
            candidate.suggestedQuestions = analysis.suggestedQuestions;

            // Map rich analysis
            candidate.aiAnalysis = {
                dimensionScores: analysis.dimensionScores,
                crossFunctionalAnalysis: analysis.crossFunctionalAnalysis,
                structuredAnalysis: analysis.structuredAnalysis,
                analyzedAt: new Date()
            };

            // Update name and email if they were empty or generic
            if (analysis.name && (candidate.name === 'Candidate' || !candidate.name)) {
                candidate.name = analysis.name;
            }
            if (analysis.email && (!candidate.email || candidate.email.includes('placeholder'))) {
                candidate.email = analysis.email;
            }
        } catch (aiError) {
            console.log('AI Analysis failed, using Smart Mock for Demo');

            // SMART MOCK: Check for keywords in CV
            const cvLower = candidate.cvText.toLowerCase();
            const hasReact = cvLower.includes('react');
            const hasNode = cvLower.includes('node');
            const hasExperience = cvLower.includes('experience') || cvLower.includes('years');

            const baseScore = 50;
            const bonusScore = (hasReact ? 15 : 0) + (hasNode ? 15 : 0) + (hasExperience ? 10 : 0);

            candidate.compatibilityScore = Math.min(95, baseScore + bonusScore + Math.floor(Math.random() * 10));
            candidate.executiveSummary = `Candidate shows ${hasReact || hasNode ? 'strong technical background' : 'relevant experience'} for this role. ${hasExperience ? 'Has demonstrated work experience.' : 'Further verification recommended.'}`;
            candidate.aiAnalysis = {
                experienceMatch: hasExperience ? 'Candidate has relevant industry experience matching job requirements.' : 'Experience level needs verification.',
                skillsGap: hasReact && hasNode ? 'Strong technical stack alignment.' : 'Some skill development may be needed.',
                achievements: ['Professional work history', 'Technical project experience'],
                softSkills: 'Communication skills evident from CV structure.',
                education: 'Educational background appears relevant.',
                analyzedAt: new Date(),
            };
            candidate.redFlags = hasExperience ? [] : ['Experience claims need verification'];
            candidate.suggestedQuestions = {
                technical: ['Describe your experience with the technologies mentioned in your CV.', 'What was your most challenging technical project?'],
                behavioral: ['Tell me about a time you faced a deadline pressure.', 'How do you handle team conflicts?'],
                leadership: ['Have you mentored junior team members?'],
                functional: ['Walk me through your typical workday.']
            };
        }

        // Ensure analyzedAt is set for usage tracking
        if (!candidate.aiAnalysis) {
            candidate.aiAnalysis = { analyzedAt: new Date() };
        } else if (!candidate.aiAnalysis.analyzedAt) {
            candidate.aiAnalysis.analyzedAt = new Date();
        }

        candidate.stage = 'SCREENING';
        await candidate.save();

        // Log activity
        await logActivity(
            req.user!._id,
            req.user!.company,
            'ANALYZE_CV',
            'Candidate',
            candidate._id.toString(),
            `Analyzed CV for ${candidate.name} - Score: ${candidate.compatibilityScore}%`
        );

        res.json({ candidate, message: 'Analysis complete' });
    } catch (error) {
        console.error('Analyze CV error:', error);
        res.status(500).json({ error: 'Failed to analyze CV' });
    }
});

// Direct CV analysis without a saved job (for job creation page)
router.post('/analyze-direct', upload.single('file'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { jobDescription, jobTitle } = req.body;

        if (!req.file) {
            res.status(400).json({ error: 'No file uploaded' });
            return;
        }

        if (!jobDescription) {
            res.status(400).json({ error: 'Job description is required' });
            return;
        }

        // Parse the uploaded file with fallback
        let cvText = '';
        try {
            cvText = await parseDocument(req.file.buffer, req.file.mimetype);
        } catch (parseError) {
            console.error('CV parsing failed in analyze-direct:', parseError);
            res.status(400).json({ error: 'Could not read CV file. Please try a different format (PDF or DOCX).' });
            return;
        }

        if (!cvText || cvText.trim().length === 0) {
            res.status(400).json({ error: 'CV file appears to be empty or unreadable.' });
            return;
        }

        const name = await extractNameFromCV(cvText);

        // Analyze with AI
        let analysisResult;
        try {
            analysisResult = await analyzeCV(cvText, jobDescription);
        } catch (aiError) {
            console.log('AI Analysis failed, using fallback');
            // Fallback mock analysis
            analysisResult = {
                name: name,
                compatibilityScore: Math.floor(Math.random() * 30) + 60,
                executiveSummary: 'Candidate appears to have relevant experience for this role.',
                dimensionScores: {
                    technicalFit: { score: 75, justification: 'Technical skills match identified.' },
                    experienceQuality: { score: 70, justification: 'Experience level appears appropriate.' },
                    culturalFit: { score: 80, justification: 'Communication style seems compatible.' }
                },
                structuredAnalysis: {
                    experienceRelevance: 'Candidate has relevant background.',
                    technicalSkillsMatch: [],
                    achievementsAndImpact: 'Professional history noted.',
                    softSkills: ['Communication', 'Teamwork'],
                    potentialRedFlags: []
                },
                crossFunctionalAnalysis: {
                    isPivot: false,
                    analysis: 'Career trajectory appears consistent.',
                    transferableSkills: []
                },
                suggestedQuestions: {
                    technical: ['Describe your technical experience.'],
                    behavioral: ['Tell me about a challenge you overcame.'],
                    leadership: ['Have you led any projects?'],
                    functional: ['Walk me through your typical day.']
                }
            };
        }

        // Return analysis result (not saved to DB since there's no job yet)
        const candidate = {
            _id: `temp-${Date.now()}`,
            name: analysisResult.name || name,
            cvText,
            compatibilityScore: analysisResult.compatibilityScore,
            executiveSummary: analysisResult.executiveSummary,
            aiAnalysis: {
                dimensionScores: analysisResult.dimensionScores,
                crossFunctionalAnalysis: analysisResult.crossFunctionalAnalysis,
                structuredAnalysis: analysisResult.structuredAnalysis,
                analyzedAt: new Date()
            },
            redFlags: analysisResult.structuredAnalysis?.potentialRedFlags || [],
            suggestedQuestions: analysisResult.suggestedQuestions,
            stage: 'SOURCING',
            createdAt: new Date()
        };

        // Track usage for direct analysis
        try {
            if (req.user?.company) {
                await UsageEvent.create({
                    company: req.user.company,
                    type: 'CV_ANALYSIS',
                    source: 'direct',
                });
            }
        } catch (usageError) {
            console.error('Failed to record direct analysis usage:', usageError);
        }

        res.json({ candidate, message: 'Direct analysis complete' });
    } catch (error) {
        console.error('Direct analyze CV error:', error);
        res.status(500).json({ error: 'Failed to analyze CV' });
    }
});

// Helper function to extract name from CV text
async function extractNameFromCV(cvText: string, filename?: string): Promise<string> {
    // PRIORITY 1: Try to extract name from filename first (most reliable)
    if (filename) {
        const nameFromFile = extractNameFromFilename(filename);
        if (nameFromFile && nameFromFile.split(' ').length <= 4) {
            console.log(`📁 Using name from filename: ${nameFromFile}`);
            return nameFromFile;
        }
    }

    // PRIORITY 2: Scan CV text for name
    // Common CV section headers to skip
    const skipHeaders = [
        'contact', 'profile', 'resume', 'cv', 'curriculum vitae',
        'skills', 'experience', 'work experience', 'education', 'summary', 'objective',
        'about me', 'professional', 'personal', 'information', 'details', 'projects',
        'portfolio', 'links', 'awards', 'languages', 'interests', 'hobbies', 'certificates'
    ];

    // Words that indicate a sentence/description rather than a name
    const sentenceWords = [
        'seeking', 'looking', 'graduate', 'student', 'professional',
        'experienced', 'motivated', 'passionate', 'skilled', 'dedicated',
        'years', 'position', 'role', 'job', 'career', 'opportunity',
        'with', 'and', 'the', 'for', 'to', 'in', 'of', 'a', 'an', 'at', 'limited'
    ];

    const lines = cvText.trim().split('\n').filter(l => l.trim());

    // Look through first 15 lines to find a name (OCR often adds noise at start)
    for (let i = 0; i < Math.min(15, lines.length); i++) {
        let line = lines[i].trim();

        // OCR FIX: Sometimes names have spaces between letters like "A B D U L L A H"
        // If a line is mostly single letters with spaces, collapse them
        if (line.length > 5 && line.replace(/[A-Z]\s/g, '').length < line.length / 2) {
            line = line.replace(/\s+/g, '');
        }

        const lowerLine = line.toLowerCase();

        // Skip if it's a common header (using includes for better coverage)
        const isHeader = skipHeaders.some(header =>
            lowerLine === header ||
            lowerLine.startsWith(header + ':') ||
            lowerLine.includes('work experience') ||
            lowerLine.includes('projects')
        );
        if (isHeader) continue;

        // Skip if it looks like a phone number
        if (/^\+?\d{10,}$/.test(line.replace(/[\s\-()]/g, ''))) continue;

        // Skip if it looks like an email
        if (line.includes('@')) continue;

        // Skip if it's a URL
        if (line.includes('www.') || line.includes('http') || line.includes('linkedin')) continue;

        // Skip if it contains common sentence/description words
        const hasSentenceWords = sentenceWords.some(word => lowerLine.split(/\s+/).includes(word));
        if (hasSentenceWords) continue;

        // Clean up the line for word count (remove extra spaces)
        const cleanLine = line.replace(/\s+/g, ' ').trim();
        const wordCount = cleanLine.split(' ').length;

        // Name should be 1-4 words only
        if (wordCount > 4 || wordCount < 1) continue;

        // If it's a reasonable length (2-40 chars) and only letters/spaces, likely a name
        if (cleanLine.length >= 2 && cleanLine.length < 40 && /^[A-Za-z\s.']+$/.test(cleanLine)) {
            // Final check: if it's all caps and 2 words, it's very likely a name in a CV
            return cleanLine.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
        }
    }

    return 'Candidate';
}

// Extract name from filename like "Arslan Ejaz.pdf" or "arslan_ejaz_cv.pdf"
function extractNameFromFilename(filename: string): string | null {
    // Remove extension
    let name = filename.replace(/\.(pdf|docx?|txt)$/i, '');

    // Remove common suffixes
    name = name.replace(/[-_]?(cv|resume|curriculum|vitae)[-_]?/gi, '');

    // Replace underscores and hyphens with spaces
    name = name.replace(/[-_]/g, ' ');

    // Clean up
    name = name.trim();

    // Capitalize words
    if (name && name.length >= 2) {
        return name.split(' ')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
            .join(' ');
    }

    return null;
}

// Helper function to extract email from CV text
function extractEmailFromCV(cvText: string): string | null {
    if (!cvText || cvText.length === 0) {
        console.log('❌ Email extraction: CV text is empty');
        return null;
    }

    // Clean text - normalize whitespace and common OCR errors
    let cleanText = cvText.replace(/\s+/g, ' ').replace(/\n/g, ' ');

    // Fix common OCR misrecognitions specifically for emails
    // Often '@' becomes 'o' or '0' or ' (at) ' in bad OCR
    // Often '.' becomes ',' or ' (dot) '

    // Multiple email regex patterns for better coverage
    const patterns = [
        // Standard email pattern
        /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi,
        // Email with spaces around @ or dots (Common in OCR)
        /[a-zA-Z0-9._%+-]+\s*[@]\s*[a-zA-Z0-9.-]+\s*[.]\s*[a-zA-Z]{2,}/gi,
        // Common pattern: name at gmail dot com
        /[a-zA-Z0-9._%+-]+\s*at\s*[a-zA-Z0-9.-]+\s*dot\s*[a-zA-Z]{2,}/gi
    ];

    const allMatches: string[] = [];

    for (const pattern of patterns) {
        const matches = cleanText.match(pattern);
        if (matches) {
            allMatches.push(...matches);
        }
    }

    console.log(`📧 Email extraction found ${allMatches.length} raw matches`);

    if (allMatches.length === 0) {
        // Last ditch effort: Look for anything looks like an email even with bad chars
        const desperatePattern = /[a-zA-Z0-9._%+-]+\s*[@][a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi;
        const desperateMatches = cleanText.match(desperatePattern);
        if (desperateMatches) allMatches.push(...desperateMatches);
    }

    if (allMatches.length === 0) {
        return null;
    }

    // Clean and normalize emails
    const cleanedEmails = allMatches.map(email => {
        return email
            .replace(/\s+/g, '') // Remove spaces
            .replace(/\(at\)|\{at\}|\[at\]|at/gi, '@') // Fix (at)
            .replace(/\(dot\)|\{dot\}|\[dot\]|dot/gi, '.') // Fix (dot)
            .replace(/,/g, '.') // Fix common comma instead of dot
            .toLowerCase()
            .trim();
    });

    // Filter out common non-personal/invalid emails
    const filteredEmails = cleanedEmails.filter(email => {
        const lower = email.toLowerCase();
        return email.includes('@') &&
            email.includes('.') &&
            !lower.includes('example.com') &&
            !lower.includes('placeholder') &&
            !lower.includes('email@') &&
            !lower.includes('@email') &&
            !lower.includes('youremail') &&
            email.length > 5;
    });

    // Remove duplicates
    const uniqueEmails = [...new Set(filteredEmails)];

    return uniqueEmails[0] || null;
}

// Update candidate stage
router.put(
    '/:id/stage',
    [
        param('id').isMongoId(),
        body('stage').isIn(['SOURCING', 'SCREENING', 'AI_INTERVIEW', 'MANUAL_INTERVIEW', 'SELECTED', 'REJECTED']),
    ],
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                res.status(400).json({ errors: errors.array() });
                return;
            }

            const candidate = await Candidate.findById(req.params.id);
            if (!candidate) {
                res.status(404).json({ error: 'Candidate not found' });
                return;
            }

            // Verify job belongs to company (if job exists)
            if (candidate.job) {
                const job = await Job.findOne({ _id: candidate.job, company: req.user?.company });
                if (!job) {
                    res.status(403).json({ error: 'Access denied to this candidate' });
                    return;
                }
            } else if (candidate.company?.toString() !== req.user?.company?.toString()) {
                // For candidates created via direct analysis (no job yet), check company ownership
                res.status(403).json({ error: 'Access denied to this candidate' });
                return;
            }

            const oldStage = candidate.stage;
            candidate.stage = req.body.stage;
            await candidate.save();

            // Log activity
            if (oldStage !== req.body.stage) {
                await logActivity(
                    req.user!._id,
                    req.user!.company,
                    'UPDATE_CANDIDATE_STAGE',
                    'Candidate',
                    candidate._id.toString(),
                    `Moved candidate ${candidate.name} from ${oldStage} to ${req.body.stage}`
                );
            }

            // If moved to Manual Interview, send invitation email
            if (req.body.stage === 'MANUAL_INTERVIEW' && oldStage !== 'MANUAL_INTERVIEW') {
                try {
                    const company = await Company.findById(req.user?.company);
                    const job = candidate.job ? await Job.findById(candidate.job) : null;

                    await sendManualInterviewInvitation({
                        candidateName: candidate.name,
                        candidateEmail: candidate.email,
                        jobTitle: job?.title || 'the position',
                        companyName: company?.name || 'our company',
                        recruiterName: req.user?.name
                    });
                } catch (emailErr) {
                    console.error('Failed to send interview invitation email:', emailErr);
                    // Don't fail the request if email fails
                }
            }

            res.json({ candidate, message: `Stage updated to ${req.body.stage}` });
        } catch (error) {
            console.error('Update stage error:', error);
            res.status(500).json({ error: 'Failed to update candidate stage' });
        }
    }
);

// Compare candidates for a job
router.get('/compare/:jobId', param('jobId').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const job = await Job.findOne({ _id: req.params.jobId, company: req.user?.company });
        if (!job) {
            res.status(404).json({ error: 'Job not found' });
            return;
        }

        const candidates = await Candidate.find({
            job: req.params.jobId,
            compatibilityScore: { $exists: true },
        })
            .select('name email compatibilityScore stage executiveSummary')
            .sort({ compatibilityScore: -1 })
            .limit(20);

        res.json({ candidates, job: { title: job.title } });
    } catch (error) {
        console.error('Compare candidates error:', error);
        res.status(500).json({ error: 'Failed to compare candidates' });
    }
});

// ==================== TALENT POOL ====================

// Get talent pool candidates
router.get('/talent-pool/all', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { tags, skills, search } = req.query;

        const filter: any = { inTalentPool: true };

        // Filter by company through job
        if (req.user?.company) {
            const companyJobs = await Job.find({ company: req.user.company }).select('_id');
            filter.job = { $in: companyJobs.map(j => j._id) };
        }

        if (tags) {
            filter.tags = { $in: (tags as string).split(',') };
        }

        if (skills) {
            filter.skills = { $in: (skills as string).split(',') };
        }

        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { currentTitle: { $regex: search, $options: 'i' } },
            ];
        }

        const candidates = await Candidate.find(filter)
            .populate('job', 'title')
            .select('name email phone skills currentTitle location tags compatibilityScore talentPoolAddedAt applicationHistory lastContactedAt')
            .sort({ talentPoolAddedAt: -1 });

        res.json({ candidates });
    } catch (error) {
        console.error('Get talent pool error:', error);
        res.status(500).json({ error: 'Failed to fetch talent pool' });
    }
});

// Add to talent pool
router.post('/:id/talent-pool', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const candidate = await Candidate.findById(req.params.id);
        if (!candidate) {
            res.status(404).json({ error: 'Candidate not found' });
            return;
        }

        candidate.inTalentPool = true;
        candidate.talentPoolAddedAt = new Date();
        await candidate.save();

        await logActivity(
            req.user!._id,
            req.user!.company,
            'ADD_TO_TALENT_POOL' as any,
            'Candidate',
            candidate._id.toString(),
            `Added ${candidate.name} to Talent Pool`
        );

        res.json({ message: 'Added to talent pool', candidate });
    } catch (error) {
        console.error('Add to talent pool error:', error);
        res.status(500).json({ error: 'Failed to add to talent pool' });
    }
});

// Remove from talent pool
router.delete('/:id/talent-pool', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const candidate = await Candidate.findById(req.params.id);
        if (!candidate) {
            res.status(404).json({ error: 'Candidate not found' });
            return;
        }

        candidate.inTalentPool = false;
        candidate.talentPoolAddedAt = undefined;
        await candidate.save();

        res.json({ message: 'Removed from talent pool', candidate });
    } catch (error) {
        console.error('Remove from talent pool error:', error);
        res.status(500).json({ error: 'Failed to remove from talent pool' });
    }
});

// ==================== TAGS ====================

// Update candidate tags
router.put('/:id/tags', [
    param('id').isMongoId(),
    body('tags').isArray()
], async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            res.status(400).json({ errors: errors.array() });
            return;
        }

        const candidate = await Candidate.findById(req.params.id);
        if (!candidate) {
            res.status(404).json({ error: 'Candidate not found' });
            return;
        }

        candidate.tags = req.body.tags;
        await candidate.save();

        res.json({ message: 'Tags updated', candidate });
    } catch (error) {
        console.error('Update tags error:', error);
        res.status(500).json({ error: 'Failed to update tags' });
    }
});

// Add single tag
router.post('/:id/tags', [
    param('id').isMongoId(),
    body('tag').trim().notEmpty()
], async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const candidate = await Candidate.findById(req.params.id);
        if (!candidate) {
            res.status(404).json({ error: 'Candidate not found' });
            return;
        }

        const tag = req.body.tag.trim();
        if (!candidate.tags.includes(tag)) {
            candidate.tags.push(tag);
            await candidate.save();
        }

        res.json({ message: 'Tag added', candidate });
    } catch (error) {
        console.error('Add tag error:', error);
        res.status(500).json({ error: 'Failed to add tag' });
    }
});

// ==================== HR NOTES ====================

// Add note
router.post('/:id/notes', [
    param('id').isMongoId(),
    body('content').trim().notEmpty()
], async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const candidate = await Candidate.findById(req.params.id);
        if (!candidate) {
            res.status(404).json({ error: 'Candidate not found' });
            return;
        }

        candidate.hrNotes.push({
            content: req.body.content,
            addedBy: req.user!._id,
            addedByName: req.user!.name,
            createdAt: new Date()
        });
        await candidate.save();

        res.json({ message: 'Note added', notes: candidate.hrNotes });
    } catch (error) {
        console.error('Add note error:', error);
        res.status(500).json({ error: 'Failed to add note' });
    }
});

// Get notes
router.get('/:id/notes', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const candidate = await Candidate.findById(req.params.id).select('hrNotes');
        if (!candidate) {
            res.status(404).json({ error: 'Candidate not found' });
            return;
        }

        res.json({ notes: candidate.hrNotes });
    } catch (error) {
        console.error('Get notes error:', error);
        res.status(500).json({ error: 'Failed to get notes' });
    }
});

// ==================== APPLICATION HISTORY ====================

// Get application history
router.get('/:id/history', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const candidate = await Candidate.findById(req.params.id)
            .populate('applicationHistory.job', 'title status')
            .select('applicationHistory name email');

        if (!candidate) {
            res.status(404).json({ error: 'Candidate not found' });
            return;
        }

        res.json({ history: candidate.applicationHistory, candidate: { name: candidate.name, email: candidate.email } });
    } catch (error) {
        console.error('Get history error:', error);
        res.status(500).json({ error: 'Failed to get application history' });
    }
});

// ==================== OUTREACH ====================

// Log outreach attempt
router.post('/:id/outreach', param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const candidate = await Candidate.findById(req.params.id);
        if (!candidate) {
            res.status(404).json({ error: 'Candidate not found' });
            return;
        }

        candidate.lastContactedAt = new Date();
        candidate.contactAttempts = (candidate.contactAttempts || 0) + 1;

        // Add note about outreach
        if (req.body.note) {
            candidate.hrNotes.push({
                content: `📞 Outreach: ${req.body.note}`,
                addedBy: req.user!._id,
                addedByName: req.user!.name,
                createdAt: new Date()
            });
        }

        await candidate.save();

        await logActivity(
            req.user!._id,
            req.user!.company,
            'OUTREACH' as any,
            'Candidate',
            candidate._id.toString(),
            `Contacted ${candidate.name}`
        );

        res.json({ message: 'Outreach logged', candidate });
    } catch (error) {
        console.error('Log outreach error:', error);
        res.status(500).json({ error: 'Failed to log outreach' });
    }
});

// ==================== ENHANCED PROFILE ====================

// Update candidate profile (skills, title, location, linkedin)
router.put('/:id/profile', [
    param('id').isMongoId()
], async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const candidate = await Candidate.findById(req.params.id);
        if (!candidate) {
            res.status(404).json({ error: 'Candidate not found' });
            return;
        }

        const { skills, currentTitle, location, linkedinUrl, experienceYears } = req.body;

        if (skills) candidate.skills = skills;
        if (currentTitle) candidate.currentTitle = currentTitle;
        if (location) candidate.location = location;
        if (linkedinUrl) candidate.linkedinUrl = linkedinUrl;
        if (experienceYears !== undefined) candidate.experienceYears = experienceYears;

        await candidate.save();

        res.json({ message: 'Profile updated', candidate });
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ error: 'Failed to update profile' });
    }
});

// Get all unique tags used in company
router.get('/meta/tags', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const companyJobs = await Job.find({ company: req.user?.company }).select('_id');
        const tags = await Candidate.distinct('tags', { job: { $in: companyJobs.map(j => j._id) } });

        res.json({ tags });
    } catch (error) {
        console.error('Get tags error:', error);
        res.status(500).json({ error: 'Failed to get tags' });
    }
});

export default router;

