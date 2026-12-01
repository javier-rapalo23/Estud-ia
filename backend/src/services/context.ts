import { config } from '../config.js';
import { generateText } from './ai.js';

interface DocLike {
  filename: string;
  text: string;
}

const CHUNK_CHARS = 60_000;

function splitInChunks(text: string, size: number): string[] {
  const chunks: string[] = [];
  let i = 0;
  while (i < text.length) {
    let end = Math.min(i + size, text.length);
    // Cortar en un salto de párrafo cercano para no partir ideas a la mitad
    if (end < text.length) {
      const br = text.lastIndexOf('\n\n', end);
      if (br > i + size * 0.6) end = br;
    }
    chunks.push(text.slice(i, end));
    i = end;
  }
  return chunks;
}

/**
 * Arma el contexto que se envía a la IA.
 * - Si cabe, manda el texto completo de todos los documentos.
 * - Si no, condensa cada documento por partes (map) en notas de estudio detalladas
 *   y usa esas notas como contexto (reduce).
 */
export async function buildContext(docs: DocLike[]): Promise<string> {
  const full = docs.map((d) => `=== Documento: ${d.filename} ===\n${d.text}`).join('\n\n');
  if (full.length <= config.maxContextChars) return full;

  const condensed: string[] = [];
  for (const doc of docs) {
    const parts = splitInChunks(doc.text, CHUNK_CHARS);
    const notes = await Promise.all(
      parts.map((part, idx) =>
        generateText(
          'Eres un asistente que condensa material de estudio sin perder conceptos, definiciones, fechas, fórmulas, datos ni ejemplos clave. Escribe en español.',
          `Condensa esta parte (${idx + 1}/${parts.length}) del documento "${doc.filename}" en notas de estudio detalladas:\n\n${part}`,
          3000,
        ),
      ),
    );
    condensed.push(`=== Documento: ${doc.filename} (notas condensadas) ===\n${notes.join('\n\n')}`);
  }
  return condensed.join('\n\n');
}
