/**
 * Extracts plain text from a CV file inside the browser; the file itself is never uploaded.
 * The parsers are large, so each is downloaded only when its file type is picked.
 */
export const ACCEPTED_FILES = '.pdf,.docx,.txt';
const MAX_FILE_BYTES = 5 * 1024 * 1024;

export class DocumentError extends Error {}

export async function readDocument(file: File): Promise<string> {
  if (file.size > MAX_FILE_BYTES) throw new DocumentError('The file is larger than 5 MB.');

  const extension = file.name.split('.').pop()?.toLowerCase();
  if (extension !== 'pdf' && extension !== 'docx' && extension !== 'txt') {
    throw new DocumentError('Use a PDF, Word (.docx) or text file.');
  }

  let text: string;
  try {
    if (extension === 'pdf') text = await readPdf(file);
    else if (extension === 'docx') text = await readDocx(file);
    else text = await file.text();
  } catch {
    throw new DocumentError('Could not read this file. It may be damaged or password protected.');
  }

  const cleaned = text
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (!cleaned) {
    throw new DocumentError('No text found. A scanned CV is an image: paste the text instead.');
  }
  return cleaned;
}

async function readPdf(file: File): Promise<string> {
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;

  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const document = await task.promise;
    const pages: string[] = [];
    for (let number = 1; number <= document.numPages; number += 1) {
      const { items } = await (await document.getPage(number)).getTextContent();
      pages.push(
        items.map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : '') : '')).join(''),
      );
    }
    return pages.join('\n\n');
  } finally {
    await task.destroy();
  }
}

async function readDocx(file: File): Promise<string> {
  const { default: mammoth } = await import('mammoth');
  const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  return value;
}
