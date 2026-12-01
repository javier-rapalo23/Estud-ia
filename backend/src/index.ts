import cors from 'cors';
import express from 'express';
import { config } from './config.js';
import { errorHandler } from './errors.js';
import { outputsRouter } from './routes/outputs.js';
import { studySetsRouter } from './routes/studySets.js';

const app = express();

app.use(cors({ origin: config.corsOrigin }));
app.use(express.json({ limit: '1mb' }));

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});
app.use('/api/study-sets', studySetsRouter);
app.use('/api/outputs', outputsRouter);

app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`API escuchando en http://localhost:${config.port}`);
});
