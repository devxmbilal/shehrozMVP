import Imap from 'imap';
import { simpleParser, ParsedMail, Attachment } from 'mailparser';
import { EmailConfig, ProcessedEmail, Candidate, IEmailConfig, Job } from '../../models';
import { parseCV, isValidCVFormat, getFileType } from './cvParser';
import { analyzeCVFull } from './cvAnalyzer';
import { Types } from 'mongoose';
import axios from 'axios';

// Store active polling intervals
const activePollers: Map<string, NodeJS.Timeout> = new Map();

/**
 * Start email agent for a company
 */
export async function startEmailAgent(companyId: string): Promise<boolean> {
    try {
        const config = await EmailConfig.findOne({ company: companyId });

        if (!config) {
            throw new Error('Email configuration not found');
        }

        if (!config.email || !config.appPassword) {
            throw new Error('Email credentials not configured');
        }

        // Stop existing poller if any
        stopEmailAgent(companyId);

        // Start polling
        const intervalMs = (config.pollingInterval || 5) * 60 * 1000;

        // Initial fetch
        await fetchAndProcessEmails(config);

        // Schedule recurring fetch
        const poller = setInterval(async () => {
            try {
                await fetchAndProcessEmails(config);
            } catch (error) {
                console.error(`Email agent error for company ${companyId}:`, error);
            }
        }, intervalMs);

        activePollers.set(companyId, poller);

        // Update config
        config.isActive = true;
        await config.save();

        console.log(`📧 Email agent started for company ${companyId}`);
        return true;
    } catch (error) {
        console.error('Failed to start email agent:', error);
        return false;
    }
}

/**
 * Stop email agent for a company
 */
export function stopEmailAgent(companyId: string): boolean {
    const poller = activePollers.get(companyId);
    if (poller) {
        clearInterval(poller);
        activePollers.delete(companyId);
        console.log(`📧 Email agent stopped for company ${companyId}`);
        return true;
    }
    return false;
}

/**
 * Check if email agent is running
 */
export function isAgentRunning(companyId: string): boolean {
    return activePollers.has(companyId);
}

/**
 * Fetch and process new emails
 */
async function fetchAndProcessEmails(config: IEmailConfig): Promise<void> {
    return new Promise((resolve, reject) => {
        const imap = new Imap({
            user: config.email,
            password: config.appPassword,
            host: config.imapHost || 'imap.gmail.com',
            port: config.imapPort || 993,
            tls: true,
            tlsOptions: { rejectUnauthorized: false }
        });

        imap.once('ready', () => {
            imap.openBox('INBOX', false, (err, box) => {
                if (err) {
                    imap.end();
                    reject(err);
                    return;
                }

                // Search for unread emails from last 24 hours
                // Removed explicit 'attachment' filter to support Drive links
                const yesterday = new Date();
                yesterday.setDate(yesterday.getDate() - 1);

                imap.search(['UNSEEN', ['SINCE', yesterday]], async (err, results) => {
                    if (err) {
                        imap.end();
                        reject(err);
                        return;
                    }

                    if (!results || results.length === 0) {
                        console.log('📭 No new emails to process');
                        imap.end();
                        resolve();
                        return;
                    }

                    console.log(`📬 Found ${results.length} new emails`);

                    const fetch = imap.fetch(results, {
                        bodies: '',
                        struct: true
                    });

                    const emailsToProcess: Buffer[] = [];

                    fetch.on('message', (msg, seqno) => {
                        const chunks: Buffer[] = [];

                        msg.on('body', (stream: NodeJS.ReadableStream) => {
                            stream.on('data', (chunk: Buffer) => {
                                chunks.push(chunk);
                            });

                            stream.once('end', () => {
                                emailsToProcess.push(Buffer.concat(chunks));
                            });
                        });
                    });

                    fetch.once('error', (err) => {
                        console.error('Fetch error:', err);
                    });

                    fetch.once('end', async () => {
                        console.log('✅ Email fetch completed, processing...');

                        for (const emailBuffer of emailsToProcess) {
                            try {
                                const parsed = await simpleParser(emailBuffer);
                                await processEmail(parsed, config);
                            } catch (error) {
                                console.error('Email parsing error:', error);
                            }
                        }

                        imap.end();
                        resolve();
                    });
                });
            });
        });

        imap.once('error', (err: Error) => {
            console.error('IMAP error:', err);
            reject(err);
        });

        imap.once('end', () => {
            console.log('IMAP connection ended');
        });

        imap.connect();
    });
}

/**
 * Filter for Recruitment related emails
 */
function isRecruitmentRelated(subject: string = '', body: string = '', from: string = ''): { isRelated: boolean; reason: string } {
    const text = (subject + ' ' + body).toLowerCase();
    const headers = subject.toLowerCase(); // Checking subject specifically for strong signals

    // 1. Blacklist (Ads, Spam, Promotions)
    const spamKeywords = [
        'newsletter', 'unsubscribe', 'marketing', 'promotion', 'limited time offer',
        'exclusive deal', 'webinar', 'sale off', '% off', 'buy now', 'clearance',
        'alert:', 'digest', 'weekly update', 'notifications@', 'no-reply@'
    ];

    if (spamKeywords.some(w => text.includes(w) || from.toLowerCase().includes(w))) {
        return { isRelated: false, reason: 'Detected as Spam/Marketing' };
    }

    // 2. Whitelist (Recruitment indicators)
    const recruitmentKeywords = [
        'cv', 'resume', 'curriculum vitae', 'application', 'applying',
        'job', 'position', 'candidate', 'hiring', 'vacancy', 'career',
        'role', 'opportunity', 'cover letter', 'recruit', 'talent'
    ];

    if (recruitmentKeywords.some(w => text.includes(w))) {
        return { isRelated: true, reason: 'Keyword Match' };
    }

    // Default Allow if looks personal but not explicitly spam? 
    // Or Default Deny? 
    // User asked "just jo jobs wali hai os ko hi analysis kry".
    // So if no recruitment keyword is found, strictly skip.
    return { isRelated: false, reason: 'No intent detected' };
}

/**
 * Extract Google Drive Link from text
 */
function extractDriveLink(text: string): { fileId: string; type: 'view' | 'id' } | null {
    // Match standard view links: https://drive.google.com/file/d/FILE_ID/view
    const viewMatch = text.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (viewMatch) return { fileId: viewMatch[1], type: 'view' };

    // Match id links: https://drive.google.com/open?id=FILE_ID
    const idMatch = text.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/);
    if (idMatch) return { fileId: idMatch[1], type: 'id' };

    return null;
}

/**
 * Download file from Google Drive (Public)
 */
async function downloadDriveFile(fileId: string): Promise<{ buffer: Buffer; filename: string; mimeType: string } | null> {
    try {
        const url = `https://drive.google.com/uc?export=download&id=${fileId}`;
        const response = await axios.get(url, { responseType: 'arraybuffer' });

        const contentDisposition = response.headers['content-disposition'];
        let filename = 'google-drive-document.pdf'; // Default fallback

        if (contentDisposition) {
            const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
            if (filenameMatch) {
                filename = filenameMatch[1];
            }
        }

        // Basic extension check fallback if MIME is generic
        const contentType = response.headers['content-type'];
        if (contentType?.includes('pdf') && !filename.endsWith('.pdf')) filename += '.pdf';
        if (contentType?.includes('word') && !filename.endsWith('.docx')) filename += '.docx';

        return {
            buffer: Buffer.from(response.data),
            filename,
            mimeType: contentType || 'application/pdf'
        };
    } catch (error) {
        console.error('Error downloading from Drive:', error);
        return null;
    }
}

/**
 * Process a single email
 */
async function processEmail(mail: ParsedMail, config: IEmailConfig): Promise<void> {
    const messageId = mail.messageId || `${Date.now()}-${Math.random()}`;
    const companyId = config.company.toString();

    try {
        // Check if already processed
        const existing = await ProcessedEmail.findOne({ messageId });
        if (existing) {
            console.log(`⏭️ Email already processed: ${messageId}`);
            return;
        }

        // --- SMART FILTERING ---
        const filterCheck = isRecruitmentRelated(
            mail.subject,
            (mail.text || mail.html || ''),
            (mail.from?.text || '')
        );

        if (!filterCheck.isRelated) {
            console.log(`🚫 SKIPPING: ${mail.subject} (${filterCheck.reason})`);
            // We don't save skipped emails to DB to keep clean, or we can save with status 'IGNORED'
            // Saving as IGNORED is better for debugging.
            await ProcessedEmail.create({
                company: config.company,
                messageId,
                from: mail.from?.text || 'Unknown',
                subject: mail.subject || 'No Subject',
                receivedAt: mail.date || new Date(),
                status: 'SKIPPED',
                errorMessage: `Filtered: ${filterCheck.reason}`
            });
            return;
        }
        // -----------------------

        // Create processed email record
        const processedEmail = new ProcessedEmail({
            company: config.company,
            messageId,
            from: mail.from?.text || 'Unknown',
            subject: mail.subject || 'No Subject',
            receivedAt: mail.date || new Date(),
            status: 'PROCESSING'
        });

        // 1. Try to find valid attachment first
        let cvAttachment: any = findCVAttachment(mail.attachments || []);
        let originType = 'attachment';

        // 2. If no attachment, check for Google Drive links
        if (!cvAttachment) {
            console.log('🔍 No ID valid attachment, checking for Drive links...');
            const driveLink = extractDriveLink(mail.text || mail.html || '');

            if (driveLink) {
                console.log(`🔗 Found Drive Link: ${driveLink.fileId} (Type: ${driveLink.type})`);
                try {
                    const driveFile = await downloadDriveFile(driveLink.fileId);
                    if (driveFile) {
                        cvAttachment = {
                            filename: driveFile.filename,
                            content: driveFile.buffer,
                            contentType: driveFile.mimeType,
                            size: driveFile.buffer.length
                        };
                        originType = 'drive_link';
                        processedEmail.errorMessage = 'Source: Google Drive Link'; // Log source
                    }
                } catch (err) {
                    console.error('Failed to download Drive file:', err);
                }
            }
        }

        if (!cvAttachment) {
            processedEmail.status = 'SKIPPED';
            processedEmail.errorMessage = 'No CV attachment or valid Drive link found';
            await processedEmail.save();
            console.log(`⏭️ No valid CV found in email: ${mail.subject}`);
            return;
        }

        processedEmail.attachmentName = cvAttachment.filename || 'unknown';
        processedEmail.attachmentType = getFileType(cvAttachment.filename || '');

        // Parse CV
        console.log(`📄 Parsing CV (${originType}): ${cvAttachment.filename}`);
        const cvText = await parseCV(cvAttachment.content, cvAttachment.filename || 'document.pdf');
        processedEmail.cvText = cvText.substring(0, 50000); // Store first 50k chars

        // Try to extract Job ID from subject line [JOB-xxx]
        const jobIdMatch = (mail.subject || '').match(/\[JOB-([a-f0-9]{24})\]/i);
        let targetJob: any = null;

        if (jobIdMatch) {
            const jobId = jobIdMatch[1];
            console.log(`🎯 Found Job ID in subject: ${jobId}`);

            // Check if this job is allowed if restrictions are active
            const isAllowed = !config.targetJobIds || config.targetJobIds.length === 0 ||
                config.targetJobIds.some(id => id.toString() === jobId);

            if (isAllowed) {
                targetJob = await Job.findOne({
                    _id: jobId,
                    company: config.company,
                    isActive: true
                });
            } else {
                console.log(`⚠️ Job ID ${jobId} not in allowed targets, will use AI match`);
            }

            if (targetJob) {
                console.log(`✅ Matched to job: ${targetJob.title}`);
            }
        }

        // Analyze with AI (for candidate info and fallback job matching)
        console.log(`🤖 Analyzing CV from: ${mail.from?.text}`);

        const restrictToJobIds = (config.targetJobIds && config.targetJobIds.length > 0)
            ? config.targetJobIds.map(id => id.toString())
            : undefined;

        const analysis = await analyzeCVFull(cvText, companyId, restrictToJobIds);

        processedEmail.extractedCandidate = analysis.extractedCandidate;

        // Use explicit Job ID if found, otherwise use AI matched job
        if (targetJob) {
            processedEmail.matchedJob = targetJob._id;
            processedEmail.matchedJobTitle = targetJob.title;
            processedEmail.compatibilityScore = 100; // Direct application = 100% match
            processedEmail.aiAnalysis = `Direct application via email for: ${targetJob.title}`;
        } else {
            processedEmail.matchedJob = analysis.matchedJob?._id;
            processedEmail.matchedJobTitle = analysis.matchedJobTitle;
            processedEmail.compatibilityScore = analysis.compatibilityScore;
            processedEmail.aiAnalysis = analysis.aiAnalysis;
        }

        // Determine the job for candidate creation
        const jobForCandidate = targetJob || analysis.matchedJob;
        const finalScore = targetJob ? 100 : analysis.compatibilityScore;

        // Auto-create candidate if score meets threshold
        if (analysis.success &&
            finalScore >= config.autoAddThreshold &&
            jobForCandidate) {

            const candidate = await createCandidateFromEmail(
                analysis.extractedCandidate,
                jobForCandidate._id,
                companyId,
                cvText,
                mail.from?.text || ''
            );

            if (candidate) {
                processedEmail.candidateCreated = candidate._id as Types.ObjectId;
                console.log(`✅ Candidate created: ${analysis.extractedCandidate.name}`);
            }
        }

        processedEmail.status = 'COMPLETED';
        processedEmail.processedAt = new Date();
        await processedEmail.save();

        // Update config stats
        config.lastProcessedAt = new Date();
        config.totalProcessed = (config.totalProcessed || 0) + 1;
        if (processedEmail.candidateCreated) {
            config.totalCandidatesAdded = (config.totalCandidatesAdded || 0) + 1;
        }
        await config.save();

        console.log(`✅ Processed: ${mail.subject} | Score: ${analysis.compatibilityScore}%`);

    } catch (error) {
        console.error('Email processing error:', error);

        // Save error state
        await ProcessedEmail.findOneAndUpdate(
            { messageId },
            {
                company: config.company,
                messageId,
                from: mail.from?.text || 'Unknown',
                subject: mail.subject || 'No Subject',
                status: 'FAILED',
                errorMessage: (error as Error).message
            },
            { upsert: true }
        );
    }
}

/**
 * Find CV attachment from email attachments
 */
function findCVAttachment(attachments: Attachment[]): Attachment | null {
    for (const attachment of attachments) {
        if (attachment.filename && isValidCVFormat(attachment.filename)) {
            return attachment;
        }
    }
    return null;
}

/**
 * Create candidate from extracted email data
 */
async function createCandidateFromEmail(
    extracted: any,
    jobId: Types.ObjectId,
    companyId: string,
    cvText: string,
    fromEmail: string
): Promise<any> {
    try {
        // Extract email from 'from' field if not in CV
        const candidateEmail = extracted.email || extractEmailFromString(fromEmail);

        // Check for existing candidate with same email for this job
        const existing = await Candidate.findOne({
            email: candidateEmail,
            job: jobId
        });

        if (existing) {
            console.log(`⚠️ Candidate already exists: ${candidateEmail}`);
            return existing;
        }

        const candidate = new Candidate({
            name: extracted.name || 'Unknown Candidate',
            email: candidateEmail,
            phone: extracted.phone,
            cvText: cvText.substring(0, 100000),
            job: jobId,
            company: companyId,
            source: 'email',
            stage: 'SOURCING',
            aiAnalysis: {
                skills: extracted.skills || [],
                experienceSummary: extracted.experience,
                educationSummary: extracted.education,
                overallSummary: extracted.summary
            }
        });

        await candidate.save();
        return candidate;
    } catch (error) {
        console.error('Failed to create candidate:', error);
        return null;
    }
}

/**
 * Extract email from string like "John Doe <john@example.com>"
 */
function extractEmailFromString(str: string): string {
    const match = str.match(/<([^>]+)>/);
    if (match) return match[1];

    const emailMatch = str.match(/[\w.-]+@[\w.-]+\.\w+/);
    return emailMatch ? emailMatch[0] : 'unknown@email.com';
}

/**
 * Get agent status for a company
 */
export async function getAgentStatus(companyId: string) {
    const config = await EmailConfig.findOne({ company: companyId });
    const recentEmails = await ProcessedEmail.find({ company: companyId })
        .sort({ createdAt: -1 })
        .limit(10);

    return {
        isConfigured: !!config,
        isRunning: isAgentRunning(companyId),
        config: config ? {
            email: config.email,
            pollingInterval: config.pollingInterval,
            autoAddThreshold: config.autoAddThreshold,
            targetJobIds: config.targetJobIds,
            lastProcessedAt: config.lastProcessedAt,
            totalProcessed: config.totalProcessed,
            totalCandidatesAdded: config.totalCandidatesAdded
        } : null,
        recentEmails: recentEmails.map(e => ({
            id: e._id,
            from: e.from,
            subject: e.subject,
            status: e.status,
            matchedJob: e.matchedJobTitle,
            score: e.compatibilityScore,
            createdAt: e.createdAt
        }))
    };
}
