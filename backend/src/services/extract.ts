import mammoth from 'mammoth';
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import { HttpError } from '../errors.js';

export const SUPPORTED_EXTENSIONS = ['pdf', 'docx', 'txt', 'md'] as const;

export interface ExtractedFile {
  filename: string;
  mimeType: string;
  sizeBytes: number;
  text: string;
}

/** Multer entrega el nombre original en latin1; esto recupera tildes y ñ. */
export function fixFilename(name: string): string {
  return Buffer.from(name, 'latin1').toString('utf8');
}

function clean(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function extractText(file: Express.Multer.File): Promise<ExtractedFile> {
  const filename = fixFilename(file.originalname);
  const ext = filename.split('.').pop()?.toLowerCase() ?? '';
  let text: string;

  switch (ext) {
    case 'pdf':
      text = (await pdfParse(file.buffer)).text;
      break;
    case 'docx':
      text = (await mammoth.extractRawText({ buffer: file.buffer })).value;
      break;
    case 'txt':
    case 'md':
      text = file.buffer.toString('utf8');
      break;
    default:
      throw new HttpError(415, `Formato no soportado: .${ext}. Usa ${SUPPORTED_EXTENSIONS.join(', ')}.`);
  }

  text = clean(text);
  if (text.length < 50) {
    // Típico de PDFs escaneados: aquí se conectaría el paso de OCR.
    throw new HttpError(422, `"${filename}" casi no tiene texto extraíble (¿es un PDF escaneado?). Requiere OCR.`);
  }

  return { filename, mimeType: file.mimetype, sizeBytes: file.size, text };
}
