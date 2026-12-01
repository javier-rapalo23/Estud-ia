import { generateJson } from './ai.js';
import {
  ExamSchema,
  QuestionGuideSchema,
  ShortAnswerGradesSchema,
  SummarySchema,
  type Exam,
  type ExamQuestion,
  type GenerateOptions,
} from '../schemas.js';

const BASE_SYSTEM = `Eres un tutor académico experto. Trabajas EXCLUSIVAMENTE con el material proporcionado por el estudiante:
no inventes datos que no estén en los documentos. Escribe en español claro.
Cuando sea útil, indica en "source" el nombre del documento del que sale la información.`;

const DIFFICULTY_TEXT: Record<GenerateOptions['difficulty'], string> = {
  facil: 'fácil (recordar y comprender)',
  media: 'media (aplicar y relacionar conceptos)',
  dificil: 'difícil (analizar, comparar, evaluar)',
  mixta: 'mixta (combina fácil, media y difícil)',
};

const focusLine = (o: GenerateOptions) => (o.focus ? `\nEnfócate especialmente en: ${o.focus}` : '');

// ---------- Resumen ----------

export function generateSummary(context: string, o: GenerateOptions) {
  const lengthText = { breve: '3-5 secciones cortas', normal: '5-8 secciones', detallado: '8-15 secciones con detalle' }[o.length];
  return generateJson(
    SummarySchema,
    BASE_SYSTEM,
    `Crea un resumen de estudio del material (${lengthText}).${focusLine(o)}

Estructura JSON:
{
  "title": string,
  "overview": string (párrafo general),
  "keyPoints": string[] (ideas clave),
  "sections": [{ "heading": string, "content": string }],
  "glossary": [{ "term": string, "definition": string }]
}

MATERIAL:
${context}`,
  );
}

// ---------- Guía de preguntas ----------

export function generateQuestionGuide(context: string, o: GenerateOptions) {
  return generateJson(
    QuestionGuideSchema,
    BASE_SYSTEM,
    `Crea una guía de estudio con ${o.numQuestions} preguntas abiertas y su respuesta modelo.
Dificultad: ${DIFFICULTY_TEXT[o.difficulty]}. Cubre todos los temas importantes del material.${focusLine(o)}

Estructura JSON:
{
  "title": string,
  "questions": [{ "question": string, "answer": string, "topic": string, "difficulty": "facil"|"media"|"dificil", "source": string }]
}

MATERIAL:
${context}`,
  );
}

// ---------- Examen ----------

export async function generateExam(context: string, o: GenerateOptions): Promise<Exam> {
  const exam = await generateJson(
    ExamSchema,
    BASE_SYSTEM,
    `Crea un examen de ${o.numQuestions} preguntas basado en el material.
Tipos permitidos: ${o.questionTypes.join(', ')} (distribúyelos de forma equilibrada).
Dificultad: ${DIFFICULTY_TEXT[o.difficulty]}.${focusLine(o)}
Reglas:
- Opción múltiple: 4 opciones plausibles, una sola correcta, distractores creíbles. Varía la posición de la correcta.
- Verdadero/falso: afirmaciones precisas, evita trampas de redacción.
- Respuesta corta: respuesta esperada breve y una rúbrica de lo mínimo que debe mencionar.
- "explanation" justifica la respuesta correcta citando el material.

Estructura JSON:
{
  "title": string,
  "instructions": string,
  "questions": [
    { "type": "multiple_choice", "prompt": string, "options": string[], "correctIndex": number, "explanation": string, "points": number, "source": string },
    { "type": "true_false", "prompt": string, "correct": boolean, "explanation": string, "points": number, "source": string },
    { "type": "short_answer", "prompt": string, "expectedAnswer": string, "rubric": string, "explanation": string, "points": number, "source": string }
  ]
}

MATERIAL:
${context}`,
    12000,
  );

  // IDs estables y validación de índices
  exam.questions = exam.questions
    .filter((q) => q.type !== 'multiple_choice' || q.correctIndex < q.options.length)
    .map((q, i) => ({ ...q, id: `q${i + 1}` }));
  return exam;
}

/** Versión del examen sin respuestas, para quien lo va a resolver. */
export function publicExam(exam: Exam) {
  return {
    title: exam.title,
    instructions: exam.instructions,
    questions: exam.questions.map((q) => {
      const common = { id: q.id, type: q.type, prompt: q.prompt, points: q.points };
      return q.type === 'multiple_choice' ? { ...common, options: q.options } : common;
    }),
  };
}

// ---------- Calificación ----------

export interface QuestionResult {
  id: string;
  correct: boolean;
  earned: number;
  points: number;
  given: unknown;
  expected: string;
  explanation: string;
  feedback?: string;
}

function expectedText(q: ExamQuestion): string {
  if (q.type === 'multiple_choice') return q.options[q.correctIndex];
  if (q.type === 'true_false') return q.correct ? 'Verdadero' : 'Falso';
  return q.expectedAnswer;
}

export async function gradeExam(exam: Exam, answers: Record<string, unknown>) {
  const results: QuestionResult[] = [];
  const pendingShort: Extract<ExamQuestion, { type: 'short_answer' }>[] = [];

  for (const q of exam.questions) {
    const given = answers[q.id];
    if (q.type === 'short_answer') {
      if (typeof given === 'string' && given.trim()) {
        pendingShort.push(q);
        continue;
      }
    }
    const correct =
      (q.type === 'multiple_choice' && given === q.correctIndex) ||
      (q.type === 'true_false' && given === q.correct);
    results.push({
      id: q.id,
      correct,
      earned: correct ? q.points : 0,
      points: q.points,
      given: given ?? null,
      expected: expectedText(q),
      explanation: q.explanation,
    });
  }

  // Las respuestas abiertas las califica la IA en una sola llamada
  if (pendingShort.length) {
    const payload = pendingShort.map((q) => ({
      id: q.id,
      pregunta: q.prompt,
      respuestaEsperada: q.expectedAnswer,
      rubrica: q.rubric ?? '',
      respuestaEstudiante: String(answers[q.id]),
    }));
    const { grades } = await generateJson(
      ShortAnswerGradesSchema,
      'Eres un profesor justo. Calificas respuestas cortas comparándolas con la respuesta esperada y la rúbrica. Acepta sinónimos y redacción distinta si el concepto es correcto. Da retroalimentación breve en español.',
      `Califica cada respuesta con "score" entre 0 y 1 (permite crédito parcial).
Estructura JSON: { "grades": [{ "id": string, "score": number, "feedback": string }] }

${JSON.stringify(payload, null, 2)}`,
      3000,
    );
    for (const q of pendingShort) {
      const g = grades.find((x) => x.id === q.id) ?? { score: 0, feedback: 'Sin calificación' };
      results.push({
        id: q.id,
        correct: g.score >= 0.7,
        earned: Math.round(g.score * q.points * 100) / 100,
        points: q.points,
        given: answers[q.id],
        expected: q.expectedAnswer,
        explanation: q.explanation,
        feedback: g.feedback,
      });
    }
  }

  const order = new Map(exam.questions.map((q, i) => [q.id, i]));
  results.sort((a, b) => order.get(a.id)! - order.get(b.id)!);
  const score = results.reduce((s, r) => s + r.earned, 0);
  const maxScore = results.reduce((s, r) => s + r.points, 0);
  return { score, maxScore, results };
}
