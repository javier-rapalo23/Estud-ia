import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT ?? 4000),
  anthropicKey: process.env.ANTHROPIC_API_KEY ?? '',
  model: process.env.AI_MODEL ?? 'claude-sonnet-5-5',
  corsOrigin: (process.env.CORS_ORIGIN ?? 'http://localhost:3000').split(',').map((s) => s.trim()),
  maxFileMb: Number(process.env.MAX_FILE_MB ?? 20),
  maxContextChars: Number(process.env.MAX_CONTEXT_CHARS ?? 300_000),
};

if (!config.anthropicKey) {
  console.warn('[config] Falta ANTHROPIC_API_KEY: la generación con IA fallará.');
}
