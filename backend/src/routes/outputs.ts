import { Router } from 'express';
import { prisma } from '../db.js';
import { HttpError } from '../errors.js';
import { AttemptRequest, ExamSchema } from '../schemas.js';
import { gradeExam, publicExam } from '../services/generators.js';

export const outputsRouter = Router();

async function getOutputOr404(id: string) {
  const output = await prisma.output.findUnique({ where: { id } });
  if (!output) throw new HttpError(404, 'Resultado no encontrado');
  return output;
}

// Obtener un resultado (los exámenes se devuelven sin respuestas)
outputsRouter.get('/:id', async (req, res) => {
  const output = await getOutputOr404(req.params.id);
  if (output.type === 'EXAM') {
    res.json({ ...output, content: publicExam(ExamSchema.parse(output.content)) });
    return;
  }
  res.json(output);
});

outputsRouter.delete('/:id', async (req, res) => {
  await prisma.output.deleteMany({ where: { id: req.params.id } });
  res.status(204).end();
});

// Enviar respuestas de un examen y calificar
outputsRouter.post('/:id/attempts', async (req, res) => {
  const output = await getOutputOr404(req.params.id);
  if (output.type !== 'EXAM') throw new HttpError(400, 'Este resultado no es un examen');
  const { answers } = AttemptRequest.parse(req.body);

  const exam = ExamSchema.parse(output.content);
  const graded = await gradeExam(exam, answers);

  const attempt = await prisma.examAttempt.create({
    data: {
      outputId: output.id,
      answers,
      score: graded.score,
      maxScore: graded.maxScore,
      results: graded.results as object[],
    },
  });
  res.status(201).json(attempt);
});

// Historial de intentos
outputsRouter.get('/:id/attempts', async (req, res) => {
  const attempts = await prisma.examAttempt.findMany({
    where: { outputId: req.params.id },
    orderBy: { createdAt: 'desc' },
    select: { id: true, score: true, maxScore: true, createdAt: true },
  });
  res.json(attempts);
});
