import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';

export async function parseDocument(buffer: Buffer, mimeType: string): Promise<string> {
    try {
        switch (mimeType) {
            case 'application/pdf':
                return await parsePDF(buffer);

            case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
                return await parseDocx(buffer);

            case 'text/plain':
            case 'text/markdown':
                return buffer.toString('utf-8');

            default:
                throw new Error(`Unsupported file type: ${mimeType}`);
        }
    } catch (error) {
        console.error('Document parsing error:', error);
        throw new Error('Failed to parse document');
    }
}

async function parsePDF(buffer: Buffer): Promise<string> {
    const data = await pdfParse(buffer);
    return data.text.trim();
}

async function parseDocx(buffer: Buffer): Promise<string> {
    const result = await mammoth.extractRawText({ buffer });
    return result.value.trim();
}
