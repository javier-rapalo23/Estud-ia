import { z } from 'zod';

// ---------- Peticiones ----------

export const QuestionTypeEnum = z.enum(['multiple_choice', 'true_false', 'short_answer']);

export const GenerateRequest = z.object({
  type: z.enum(['SUMMARY', 'QUESTION_GUIDE', 'EXAM']),
  options: z
    .object({
      numQuestions: z.number().int().min(3).max(50).default(10),
      difficulty: z.enum(['facil', 'media', 'dificil', 'mixta']).default('mixta'),
      questionTypes: z.array(QuestionTypeEnum).min(1).default(['multiple_choice', 'true_false', 'short_answer']),
      length: z.enum(['breve', 'normal', 'detallado']).default('normal'),
      focus: z.string().max(500).optional(),
    })
    .default({}),
});
export type GenerateOptions = z.infer<typeof GenerateRequest>['options'];

export const AttemptRequest = z.object({
  answers: z.record(z.string(), z.union([z.number(), z.boolean(), z.string()])),
});

// ---------- Salidas de la IA ----------

export const SummarySchema = z.object({
  title: z.string(),
  overview: z.string(),
  keyPoints: z.array(z.string()),
  sections: z.array(z.object({ heading: z.string(), content: z.string() })),
  glossary: z.array(z.object({ term: z.string(), definition: z.string() })).default([]),
});
export type Summary = z.infer<typeof SummarySchema>;

export const QuestionGuideSchema = z.object({
  title: z.string(),
  questions: z.array(
    z.object({
      question: z.string(),
      answer: z.string(),
      topic: z.string(),
      difficulty: z.enum(['facil', 'media', 'dificil']),
      source: z.string().optional(),
    }),
  ),
});
export type QuestionGuide = z.infer<typeof QuestionGuideSchema>;

const base = {
  id: z.string().default(''),
  prompt: z.string(),
  explanation: z.string(),
  points: z.number().positive().default(1),
  source: z.string().optional(),
};

export const ExamQuestionSchema = z.discriminatedUnion('type', [
  z.object({
    ...base,
    type: z.literal('multiple_choice'),
    options: z.array(z.string()).min(2).max(6),
    correctIndex: z.number().int().min(0),
  }),
  z.object({ ...base, type: z.literal('true_false'), correct: z.boolean() }),
  z.object({ ...base, type: z.literal('short_answer'), expectedAnswer: z.string(), rubric: z.string().optional() }),
]);
export type ExamQuestion = z.infer<typeof ExamQuestionSchema>;

export const ExamSchema = z.object({
  title: z.string(),
  instructions: z.string(),
  questions: z.array(ExamQuestionSchema).min(1),
});
export type Exam = z.infer<typeof ExamSchema>;

export const ShortAnswerGradesSchema = z.object({
  grades: z.array(
    z.object({ id: z.string(), score: z.number().min(0).max(1), feedback: z.string() }),
  ),
});
