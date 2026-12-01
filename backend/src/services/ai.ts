import Anthropic from '@anthropic-ai/sdk';
import type { z } from 'zod';
import { config } from '../config.js';
import { HttpError } from '../errors.js';

const client = new Anthropic({ apiKey: config.anthropicKey });

export async function generateText(system: string, user: string, maxTokens = 4000): Promise<string> {
  const res = await client.messages.create({
    model: config.model,
    max_tokens: maxTokens,
    system,
    messages: [{ role: 'user', content: user }],
  });
  return res.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
}

/** Toma el primer bloque JSON del texto (tolera ```json ... ``` o texto alrededor). */
function extractJson(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.search(/[[{]/);
  const end = Math.max(candidate.lastIndexOf('}'), candidate.lastIndexOf(']'));
  if (start === -1 || end === -1) throw new Error('Sin JSON en la respuesta');
  return candidate.slice(start, end + 1);
}

/**
 * Pide JSON a la IA y lo valida con Zod. Si falla, reintenta una vez
 * pasándole el error para que corrija el formato.
 */
export async function generateJson<T>(
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  system: string,
  user: string,
  maxTokens = 8000,
): Promise<T> {
  const fullSystem = `${system}\n\nResponde ÚNICAMENTE con JSON válido, sin texto adicional ni bloques de código.`;
  let prompt = user;
  let lastError: unknown;

  for (let attempt = 0; attempt < 2; attempt++) {
    const raw = await generateText(fullSystem, prompt, maxTokens);
    try {
      return schema.parse(JSON.parse(extractJson(raw)));
    } catch (err) {
      lastError = err;
      prompt = `${user}\n\nTu respuesta anterior no fue válida (${String(err).slice(0, 500)}). Devuelve SOLO el JSON con la estructura pedida.`;
    }
  }
  console.error('[ai] JSON inválido tras reintento:', lastError);
  throw new HttpError(502, 'La IA devolvió un formato inválido. Intenta de nuevo.');
}
