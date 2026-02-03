// pdf.js and mammoth.js are loaded from script tags in index.html,
// so we need to declare them globally for TypeScript.
declare const pdfjsLib: any;
declare const mammoth: any;

/**
 * Parses a File object and extracts its text content, supporting .txt, .md, .docx, and .pdf.
 * @param file The File object to parse.
 * @returns A Promise that resolves with the extracted text content as a string.
 */
export const parseFile = async (file: File): Promise<string> => {
  const extension = file.name.split('.').pop()?.toLowerCase();
  const reader = new FileReader();

  return new Promise((resolve, reject) => {
    switch (extension) {
      case 'txt':
      case 'md':
        reader.onload = (e) => resolve(e.target?.result as string);
        reader.onerror = () => reject(new Error('Failed to read text file.'));
        reader.readAsText(file);
        break;

      case 'docx':
        reader.onload = async (e) => {
          try {
            const arrayBuffer = e.target?.result as ArrayBuffer;
            const result = await mammoth.extractRawText({ arrayBuffer });
            resolve(result.value);
          } catch (error) {
            console.error("Error parsing .docx file:", error);
            reject(new Error('Failed to parse .docx file.'));
          }
        };
        reader.onerror = () => reject(new Error('Failed to read .docx file.'));
        reader.readAsArrayBuffer(file);
        break;

      case 'pdf':
        // Configure the worker here to ensure pdfjsLib is loaded and to avoid race conditions.
        if (typeof pdfjsLib !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@3.4.120/build/pdf.worker.min.js`;
        }

        reader.onload = async (e) => {
          try {
            const arrayBuffer = e.target?.result as ArrayBuffer;
            const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
            let textContent = '';
            for (let i = 1; i <= pdf.numPages; i++) {
              const page = await pdf.getPage(i);
              const text = await page.getTextContent();
              // The `str` property is the correct one for pdf.js text items
              textContent += text.items.map((item: { str: string }) => item.str).join(' ');
              if (i < pdf.numPages) {
                textContent += '\n\n'; // Add space between pages for readability
              }
            }
            resolve(textContent);
          } catch (error) {
            console.error("Error parsing .pdf file:", error);
            reject(new Error('Failed to parse .pdf file.'));
          }
        };
        reader.onerror = () => reject(new Error('Failed to read .pdf file.'));
        reader.readAsArrayBuffer(file);
        break;

      case 'doc':
        reject(new Error(".doc files are not supported. Please convert to .docx or .pdf."));
        break;

      default:
        reject(new Error(`Unsupported file type: .${extension}. Please use .txt, .md, .pdf, or .docx.`));
        break;
    }
  });
};