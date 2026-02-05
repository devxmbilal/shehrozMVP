import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import Tesseract from 'tesseract.js';
import { fromBuffer } from 'pdf2pic';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

export async function parseDocument(buffer: Buffer, mimeType: string): Promise<string> {
    try {
        console.log(`📄 Parsing document with mimeType: ${mimeType}, buffer size: ${buffer.length} bytes`);

        switch (mimeType) {
            case 'application/pdf':
                return await parsePDF(buffer);

            case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
                return await parseDocx(buffer);

            case 'text/plain':
            case 'text/markdown':
                return buffer.toString('utf-8');

            default:
                console.error(`❌ Unsupported file type: ${mimeType}`);
                throw new Error(`Unsupported file type: ${mimeType}`);
        }
    } catch (error) {
        console.error('❌ Document parsing error:', error);
        throw new Error('Failed to parse document');
    }
}

async function parsePDF(buffer: Buffer): Promise<string> {
    try {
        console.log(`📄 Starting PDF parse, buffer size: ${buffer.length}`);

        // Check if buffer is valid
        if (!buffer || buffer.length === 0) {
            console.error('❌ PDF buffer is empty');
            return '';
        }

        // Check PDF header
        const header = buffer.slice(0, 5).toString();
        if (!header.startsWith('%PDF')) {
            console.error('❌ Invalid PDF header:', header);
            return '';
        }

        // First try normal text extraction
        let extractedText = '';
        try {
            const data = await pdfParse(buffer);
            extractedText = data.text.trim();
            console.log(`✅ PDF text extraction: ${extractedText.length} chars`);
        } catch (parseError) {
            console.log('⚠️ Standard PDF parsing failed, will try OCR');
        }

        // If text is too short (likely image-based PDF), try OCR
        if (extractedText.length < 100) {
            console.log('🔍 Text too short, attempting OCR...');
            const ocrText = await performOCR(buffer);
            if (ocrText && ocrText.length > extractedText.length) {
                console.log(`✅ OCR extracted more text: ${ocrText.length} chars`);
                extractedText = ocrText;
            }
        }

        console.log(`📝 Final text length: ${extractedText.length} chars`);
        console.log(`📝 First 300 chars: ${extractedText.substring(0, 300)}`);

        return extractedText;
    } catch (pdfError: any) {
        console.error('❌ PDF parsing failed:', pdfError.message);
        return '';
    }
}

async function performOCR(pdfBuffer: Buffer): Promise<string> {
    try {
        console.log('🔍 Starting OCR process...');

        // Create temp directory for images
        const tempDir = path.join(os.tmpdir(), `ocr_${Date.now()}`);
        if (!fs.existsSync(tempDir)) {
            fs.mkdirSync(tempDir, { recursive: true });
        }

        const tempPdfPath = path.join(tempDir, 'temp.pdf');
        fs.writeFileSync(tempPdfPath, pdfBuffer);

        let allText = '';

        try {
            // Try using pdf2pic to convert PDF to images
            const options = {
                density: 150,
                saveFilename: "page",
                savePath: tempDir,
                format: "png",
                width: 1200,
                height: 1600
            };

            const convert = fromBuffer(pdfBuffer, options);

            // Convert first 3 pages max (most CVs are 1-2 pages)
            for (let pageNum = 1; pageNum <= 3; pageNum++) {
                try {
                    const result = await convert(pageNum, { responseType: "image" });
                    if (result && result.path) {
                        console.log(`📸 Converted page ${pageNum} to image`);

                        // Perform OCR on the image
                        const ocrResult = await Tesseract.recognize(
                            result.path,
                            'eng',
                            {
                                logger: (m) => {
                                    if (m.status === 'recognizing text') {
                                        console.log(`🔍 OCR progress: ${Math.round(m.progress * 100)}%`);
                                    }
                                }
                            }
                        );

                        allText += ocrResult.data.text + '\n';
                        console.log(`✅ OCR page ${pageNum}: ${ocrResult.data.text.length} chars`);

                        // Clean up image file
                        try { fs.unlinkSync(result.path); } catch (e) { }
                    }
                } catch (pageError) {
                    console.log(`⚠️ Could not process page ${pageNum}`);
                    break; // No more pages
                }
            }
        } catch (convertError: any) {
            console.log('⚠️ pdf2pic failed, trying direct buffer OCR...');

            // Fallback: Try OCR directly on PDF buffer (works for some PDFs)
            try {
                const ocrResult = await Tesseract.recognize(
                    pdfBuffer,
                    'eng',
                    {
                        logger: (m) => {
                            if (m.status === 'recognizing text') {
                                console.log(`🔍 Direct OCR progress: ${Math.round(m.progress * 100)}%`);
                            }
                        }
                    }
                );
                allText = ocrResult.data.text;
                console.log(`✅ Direct OCR: ${allText.length} chars`);
            } catch (directOcrError) {
                console.error('❌ Direct OCR also failed');
            }
        }

        // Cleanup temp directory
        try {
            fs.rmSync(tempDir, { recursive: true, force: true });
        } catch (e) { }

        return allText.trim();
    } catch (ocrError: any) {
        console.error('❌ OCR failed:', ocrError.message);
        return '';
    }
}

async function parseDocx(buffer: Buffer): Promise<string> {
    try {
        const result = await mammoth.extractRawText({ buffer });
        console.log(`✅ DOCX parsed. Text length: ${result.value.length} chars`);
        return result.value.trim();
    } catch (docxError: any) {
        console.error('❌ DOCX parsing failed:', docxError.message);
        return '';
    }
}
