import { GoogleGenerativeAI } from '@google/generative-ai';
import { SystemConfig } from '../../models';
import pdfParse from 'pdf-parse';
import fs from 'fs';
import path from 'path';

interface CVAnalysisResult {
    matchScore: number;
    skillsMatched: string[];
    skillsMissing: string[];
    experienceLevel: string;
    aiSummary: string;
    strengths: string[];
    concerns: string[];
    recommendation: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'LOW';
}

// Helper to get AI config
async function getAIConfig(): Promise<{ apiKey: string; model: string }> {
    try {
        const config = await SystemConfig.findOne({ key: 'main' });
        if (config?.aiProviders) {
            const geminiConfig = config.aiProviders.find(p => p.provider === 'gemini' && p.isActive);
            if (geminiConfig?.apiKey) {
                return {
                    apiKey: geminiConfig.apiKey,
                    model: geminiConfig.model || 'gemini-1.5-flash'
                };
            }
        }
    } catch (error) {
        console.log('Using env AI config');
    }

    return {
        apiKey: process.env.GEMINI_API_KEY || '',
        model: 'gemini-1.5-flash'
    };
}

// Extract text from PDF
async function extractTextFromPDF(filePath: string): Promise<string> {
    try {
        const absolutePath = path.isAbsolute(filePath)
            ? filePath
            : path.join(process.cwd(), 'uploads', filePath);

        if (!fs.existsSync(absolutePath)) {
            console.error('PDF file not found:', absolutePath);
            return '';
        }

        const dataBuffer = fs.readFileSync(absolutePath);
        const data = await pdfParse(dataBuffer);
        return data.text || '';
    } catch (error) {
        console.error('Error extracting PDF text:', error);
        return '';
    }
}

// Main CV Analysis function
export async function analyzeCVAgainstJob(
    cvFilePath: string,
    jobTitle: string,
    jobDescription: string,
    requiredSkills: string[] = []
): Promise<CVAnalysisResult> {
    const config = await getAIConfig();

    // Extract CV text
    let cvText = '';
    if (cvFilePath.endsWith('.pdf')) {
        cvText = await extractTextFromPDF(cvFilePath);
    } else {
        // For other file types, try to read as text
        try {
            const absolutePath = path.isAbsolute(cvFilePath)
                ? cvFilePath
                : path.join(process.cwd(), 'uploads', cvFilePath);
            cvText = fs.readFileSync(absolutePath, 'utf-8');
        } catch (e) {
            cvText = '';
        }
    }

    if (!cvText || cvText.length < 50) {
        console.warn('CV text extraction failed or too short, using fallback analysis');
        return generateFallbackAnalysis(jobTitle);
    }

    if (!config.apiKey) {
        console.warn('No AI API key configured, using fallback analysis');
        return generateFallbackAnalysis(jobTitle);
    }

    try {
        const genAI = new GoogleGenerativeAI(config.apiKey);
        const model = genAI.getGenerativeModel({ model: config.model });

        const prompt = `You are an expert HR recruiter AI. Analyze the following CV/Resume against the job requirements and provide a detailed match assessment.

JOB TITLE: ${jobTitle}

JOB DESCRIPTION:
${jobDescription}

REQUIRED SKILLS: ${requiredSkills.join(', ') || 'Not specified'}

CANDIDATE CV/RESUME:
${cvText.substring(0, 8000)} 

Analyze the CV and respond in this EXACT JSON format (no markdown, no code blocks):
{
    "matchScore": <number 0-100>,
    "skillsMatched": ["skill1", "skill2"],
    "skillsMissing": ["skill1", "skill2"],
    "experienceLevel": "<Junior/Mid-Level/Senior/Expert>",
    "aiSummary": "<2-3 sentence summary of candidate fit>",
    "strengths": ["strength1", "strength2", "strength3"],
    "concerns": ["concern1", "concern2"],
    "recommendation": "<EXCELLENT/GOOD/FAIR/LOW>"
}

Scoring Guide:
- 80-100: EXCELLENT - Perfect or near-perfect match
- 60-79: GOOD - Strong candidate with minor gaps
- 40-59: FAIR - Moderate match, needs consideration
- 0-39: LOW - Poor fit, significant gaps

Be objective and thorough in your analysis.`;

        const result = await model.generateContent(prompt);
        const response = result.response;
        let text = response.text();

        // Clean up response
        text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

        const analysis = JSON.parse(text) as CVAnalysisResult;

        // Validate and clamp score
        analysis.matchScore = Math.min(100, Math.max(0, Math.round(analysis.matchScore)));

        // Set recommendation based on score
        if (analysis.matchScore >= 80) analysis.recommendation = 'EXCELLENT';
        else if (analysis.matchScore >= 60) analysis.recommendation = 'GOOD';
        else if (analysis.matchScore >= 40) analysis.recommendation = 'FAIR';
        else analysis.recommendation = 'LOW';

        console.log(`✅ CV Analysis Complete: ${analysis.matchScore}% match for ${jobTitle}`);
        return analysis;

    } catch (error: any) {
        console.error('AI CV Analysis failed:', error.message);
        return generateFallbackAnalysis(jobTitle);
    }
}

// Fallback analysis when AI is unavailable
function generateFallbackAnalysis(jobTitle: string): CVAnalysisResult {
    // Random score between 50-80 for demo
    const score = Math.floor(Math.random() * 30) + 50;

    return {
        matchScore: score,
        skillsMatched: ['Communication', 'Team Work', 'Problem Solving'],
        skillsMissing: ['Specific technical skills pending review'],
        experienceLevel: 'Mid-Level',
        aiSummary: `Candidate has applied for ${jobTitle} position. Manual review recommended as AI analysis was unavailable.`,
        strengths: ['Application submitted', 'CV uploaded successfully'],
        concerns: ['AI analysis unavailable - manual review required'],
        recommendation: score >= 60 ? 'GOOD' : 'FAIR'
    };
}

export default {
    analyzeCVAgainstJob,
    extractTextFromPDF
};
