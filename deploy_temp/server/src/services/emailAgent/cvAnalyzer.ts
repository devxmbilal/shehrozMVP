import { GoogleGenerativeAI } from '@google/generative-ai';
import { SystemConfig, Job, IJob } from '../../models';
import { IExtractedCandidate } from '../../models/ProcessedEmail';

interface JobMatchResult {
    matchedJob: IJob | null;
    matchedJobTitle: string;
    compatibilityScore: number;
    analysis: string;
}

interface CandidateExtractionResult {
    candidate: IExtractedCandidate;
    success: boolean;
    error?: string;
}

/**
 * Get active Gemini API key from system config
 */
async function getGeminiConfig(): Promise<{ apiKey: string; model: string }> {
    const config = await SystemConfig.findOne({ key: 'main' });

    if (!config?.aiProviders) {
        throw new Error('AI providers not configured');
    }

    const geminiProvider = config.aiProviders.find(
        (p: any) => p.provider === 'gemini' && p.isActive && p.apiKey
    );

    if (!geminiProvider) {
        throw new Error('Gemini AI not configured or inactive');
    }

    return {
        apiKey: geminiProvider.apiKey,
        model: geminiProvider.model || 'gemini-2.0-flash'
    };
}

/**
 * Extract candidate information from CV text using Gemini AI
 */
export async function extractCandidateInfo(cvText: string): Promise<CandidateExtractionResult> {
    try {
        const { apiKey, model } = await getGeminiConfig();
        const genAI = new GoogleGenerativeAI(apiKey);
        const geminiModel = genAI.getGenerativeModel({ model });

        const prompt = `You are an expert CV/Resume parser. Analyze the following CV text and extract structured information.

CV TEXT:
${cvText.substring(0, 8000)}

Extract and return ONLY a valid JSON object with these fields:
{
    "name": "candidate's full name",
    "email": "email address (if found)",
    "phone": "phone number (if found)",
    "skills": ["list", "of", "technical", "and", "soft", "skills"],
    "experience": "brief summary of work experience (2-3 sentences)",
    "education": "highest education level and institution",
    "summary": "professional summary in 2-3 sentences"
}

If a field is not found, use null. Return ONLY the JSON, no explanation.`;

        const result = await geminiModel.generateContent(prompt);
        const response = result.response.text();

        // Extract JSON from response
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error('Failed to extract JSON from AI response');
        }

        const extracted = JSON.parse(jsonMatch[0]);

        return {
            candidate: {
                name: extracted.name || undefined,
                email: extracted.email || undefined,
                phone: extracted.phone || undefined,
                skills: extracted.skills || [],
                experience: extracted.experience || undefined,
                education: extracted.education || undefined,
                summary: extracted.summary || undefined,
            },
            success: true
        };
    } catch (error) {
        console.error('CV extraction error:', error);
        return {
            candidate: {},
            success: false,
            error: (error as Error).message
        };
    }
}

/**
 * Match CV to active jobs and calculate compatibility score
 */
export async function matchCVToJobs(
    cvText: string,
    extractedCandidate: IExtractedCandidate,
    companyId: string,
    restrictToJobIds?: string[]
): Promise<JobMatchResult> {
    try {
        const query: any = {
            company: companyId,
            status: 'ACTIVE'
        };

        if (restrictToJobIds && restrictToJobIds.length > 0) {
            query._id = { $in: restrictToJobIds };
        }

        // Get active jobs for this company
        const activeJobs = await Job.find(query).lean();

        if (activeJobs.length === 0) {
            return {
                matchedJob: null,
                matchedJobTitle: 'No active jobs',
                compatibilityScore: 0,
                analysis: 'No active jobs found for this company'
            };
        }

        const { apiKey, model } = await getGeminiConfig();
        const genAI = new GoogleGenerativeAI(apiKey);
        const geminiModel = genAI.getGenerativeModel({ model });

        // Create job summaries for matching
        const jobSummaries = activeJobs.map((job, index) =>
            `JOB ${index + 1}: ${job.title}
Industry: ${job.industry}
Seniority: ${job.seniority}
Description: ${job.description.substring(0, 500)}...
---`
        ).join('\n\n');

        const prompt = `You are an expert recruiter. Match this candidate's profile to the most suitable job.

CANDIDATE PROFILE:
Name: ${extractedCandidate.name || 'Unknown'}
Skills: ${extractedCandidate.skills?.join(', ') || 'Not specified'}
Experience: ${extractedCandidate.experience || 'Not specified'}
Education: ${extractedCandidate.education || 'Not specified'}

AVAILABLE JOBS:
${jobSummaries}

Analyze the candidate's fit and return ONLY a valid JSON object:
{
    "bestMatchIndex": 0,
    "compatibilityScore": 75,
    "analysis": "Brief explanation of why this job matches (2-3 sentences)"
}

- bestMatchIndex: 0-based index of best matching job (0 for Job 1, 1 for Job 2, etc.)
- compatibilityScore: 0-100 score based on skills, experience, and requirements match
- analysis: Brief explanation

Return ONLY the JSON, no explanation.`;

        const result = await geminiModel.generateContent(prompt);
        const response = result.response.text();

        // Extract JSON from response
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error('Failed to extract JSON from AI response');
        }

        const matchResult = JSON.parse(jsonMatch[0]);
        const matchedIndex = Math.min(matchResult.bestMatchIndex || 0, activeJobs.length - 1);
        const matchedJob = activeJobs[matchedIndex];

        return {
            matchedJob: matchedJob as any,
            matchedJobTitle: matchedJob.title,
            compatibilityScore: Math.min(100, Math.max(0, matchResult.compatibilityScore || 0)),
            analysis: matchResult.analysis || 'Analysis not available'
        };
    } catch (error) {
        console.error('Job matching error:', error);
        return {
            matchedJob: null,
            matchedJobTitle: 'Match failed',
            compatibilityScore: 0,
            analysis: `Matching failed: ${(error as Error).message}`
        };
    }
}

/**
 * Full CV analysis pipeline
 */
export async function analyzeCVFull(cvText: string, companyId: string, restrictToJobIds?: string[]) {
    // Step 1: Extract candidate info
    const extraction = await extractCandidateInfo(cvText);

    if (!extraction.success) {
        return {
            extractedCandidate: extraction.candidate,
            matchedJob: null,
            matchedJobTitle: 'Extraction failed',
            compatibilityScore: 0,
            aiAnalysis: extraction.error || 'Failed to extract candidate information',
            success: false
        };
    }

    // Step 2: Match to jobs
    const match = await matchCVToJobs(cvText, extraction.candidate, companyId, restrictToJobIds);

    return {
        extractedCandidate: extraction.candidate,
        matchedJob: match.matchedJob,
        matchedJobTitle: match.matchedJobTitle,
        compatibilityScore: match.compatibilityScore,
        aiAnalysis: match.analysis,
        success: true
    };
}
