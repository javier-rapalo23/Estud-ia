import { Router } from 'express';
import multer from 'multer';
import { config } from '../config.js';
import { prisma } from '../db.js';
import { HttpError } from '../errors.js';
import { GenerateRequest, ExamSchema } from '../schemas.js';
import { buildContext } from '../services/context.js';
import { extractText } from '../services/extract.js';
import { generateExam, generateQuestionGuide, generateSummary, publicExam } from '../services/generators.js';

export const studySetsRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxFileMb * 1024 * 1024, files: 10 },
});

const docSelect = { id: true, filename: true, mimeType: true, sizeBytes: true, charCount: true, createdAt: true };

async function getSetOr404(id: string) {
  const set = await prisma.studySet.findUnique({ where: { id } });
  if (!set) throw new HttpError(404, 'Set de estudio no encontrado');
  return set;
}

async function extractAll(files: Express.Multer.File[] | undefined) {
  if (!files?.length) throw new HttpError(400, 'Adjunta al menos un archivo (campo "files")');
  const extracted = await Promise.all(files.map(extractText));
  return extracted.map((e) => ({ ...e, charCount: e.text.length }));
}

// Crear set con archivos
studySetsRouter.post('/', upload.array('files', 10), async (req, res) => {
  const docs = await extractAll(req.files as Express.Multer.File[]);
  const title = (req.body?.title as string | undefined)?.trim() || docs[0].filename.replace(/\.[^.]+$/, '');
  const set = await prisma.studySet.create({
    data: { title, documents: { create: docs } },
    include: { documents: { select: docSelect } },
  });
  res.status(201).json(set);
});

// Listar sets
studySetsRouter.get('/', async (_req, res) => {
  const sets = await prisma.studySet.findMany({
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { documents: true, outputs: true } } },
  });
  res.json(sets);
});

// Detalle de un set
studySetsRouter.get('/:id', async (req, res) => {
  const set = await prisma.studySet.findUnique({
    where: { id: req.params.id },
    include: {
      documents: { select: docSelect, orderBy: { createdAt: 'asc' } },
      outputs: { orderBy: { createdAt: 'desc' }, select: { id: true, type: true, options: true, createdAt: true, content: true } },
    },
  });
  if (!set) throw new HttpError(404, 'Set de estudio no encontrado');

  // Nunca exponer las respuestas del examen en el listado
  const outputs = set.outputs.map((o) =>
    o.type === 'EXAM' ? { ...o, content: publicExam(ExamSchema.parse(o.content)) } : o,
  );
  res.json({ ...set, outputs });
});

// Agregar documentos a un set existente
studySetsRouter.post('/:id/documents', upload.array('files', 10), async (req, res) => {
  const studySetId = String(req.params.id);
  await getSetOr404(studySetId);
  const docs = await extractAll(req.files as Express.Multer.File[]);
  await prisma.document.createMany({ data: docs.map((d) => ({ ...d, studySetId })) });
  res.status(201).json({ added: docs.length });
});

// Eliminar un documento
studySetsRouter.delete('/:id/documents/:docId', async (req, res) => {
  await prisma.document.deleteMany({ where: { id: req.params.docId, studySetId: req.params.id } });
  res.status(204).end();
});

// Eliminar set
studySetsRouter.delete('/:id', async (req, res) => {
  await prisma.studySet.delete({ where: { id: req.params.id } }).catch(() => {
    throw new HttpError(404, 'Set de estudio no encontrado');
  });
  res.status(204).end();
});

// Generar resumen / guía / examen
studySetsRouter.post('/:id/generate', async (req, res) => {
  const { type, options } = GenerateRequest.parse(req.body);
  const docs = await prisma.document.findMany({
    where: { studySetId: req.params.id },
    select: { filename: true, text: true },
    orderBy: { createdAt: 'asc' },
  });
  if (!docs.length) throw new HttpError(400, 'El set no tiene documentos');

  const context = await buildContext(docs);
  const content =
    type === 'SUMMARY'
      ? await generateSummary(context, options)
      : type === 'QUESTION_GUIDE'
        ? await generateQuestionGuide(context, options)
        : await generateExam(context, options);

  const output = await prisma.output.create({
    data: { studySetId: req.params.id, type, options, content },
  });

  res.status(201).json(type === 'EXAM' ? { ...output, content: publicExam(content as never) } : output);
});
