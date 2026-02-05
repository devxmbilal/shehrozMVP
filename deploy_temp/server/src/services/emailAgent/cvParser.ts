import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';

/**
 * Parse PDF file buffer to extract text
 */
export async function parsePDF(buffer: Buffer): Promise<string> {
    try {
        const data = await pdfParse(buffer);
        return cleanText(data.text);
    } catch (error) {
        console.error('PDF parsing error:', error);
        throw new Error('Failed to parse PDF file');
    }
}

/**
 * Parse DOC/DOCX file buffer to extract text
 */
export async function parseDocx(buffer: Buffer): Promise<string> {
    try {
        const result = await mammoth.extractRawText({ buffer });
        return cleanText(result.value);
    } catch (error) {
        console.error('DOCX parsing error:', error);
        throw new Error('Failed to parse DOCX file');
    }
}

/**
 * Parse CV based on file type
 */
export async function parseCV(buffer: Buffer, filename: string): Promise<string> {
    const extension = filename.toLowerCase().split('.').pop();

    switch (extension) {
        case 'pdf':
            return parsePDF(buffer);
        case 'doc':
        case 'docx':
            return parseDocx(buffer);
        default:
            throw new Error(`Unsupported file format: ${extension}`);
    }
}

/**
 * Check if file is a valid CV format
 */
export function isValidCVFormat(filename: string): boolean {
    const validExtensions = ['pdf', 'doc', 'docx'];
    const extension = filename.toLowerCase().split('.').pop();
    return validExtensions.includes(extension || '');
}

/**
 * Clean extracted text
 */
function cleanText(text: string): string {
    return text
        .replace(/\r\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .replace(/[ \t]+/g, ' ')
        .trim();
}

/**
 * Get file type from filename
 */
export function getFileType(filename: string): string {
    const extension = filename.toLowerCase().split('.').pop();
    switch (extension) {
        case 'pdf':
            return 'application/pdf';
        case 'doc':
            return 'application/msword';
        case 'docx':
            return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        default:
            return 'unknown';
    }
}
