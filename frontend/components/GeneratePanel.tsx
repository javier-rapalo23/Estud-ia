'use client';

import { useState } from 'react';
import type { Difficulty, GenerateOptions, OutputType, QuestionType } from '@/lib/types';

const LABELS: Record<OutputType, string> = {
  SUMMARY: 'Resumen',
  QUESTION_GUIDE: 'Guía de preguntas',
  EXAM: 'Examen',
};

const QT_LABELS: Record<QuestionType, string> = {
  multiple_choice: 'Opción múltiple',
  true_false: 'Verdadero / Falso',
  short_answer: 'Respuesta corta',
};

export function GeneratePanel({
  onGenerate,
  busy,
}: {
  onGenerate: (type: OutputType, options: GenerateOptions) => Promise<void>;
  busy: boolean;
}) {
  const [type, setType] = useState<OutputType>('SUMMARY');
  const [numQuestions, setNumQuestions] = useState(10);
  const [difficulty, setDifficulty] = useState<Difficulty>('mixta');
  const [length, setLength] = useState<'breve' | 'normal' | 'detallado'>('normal');
  const [questionTypes, setQuestionTypes] = useState<QuestionType[]>(['multiple_choice', 'true_false', 'short_answer']);
  const [focus, setFocus] = useState('');

  const toggleQT = (qt: QuestionType) =>
    setQuestionTypes((prev) => (prev.includes(qt) ? prev.filter((x) => x !== qt) : [...prev, qt]));

  const submit = () => {
    const options: GenerateOptions = { focus: focus.trim() || undefined };
    if (type === 'SUMMARY') options.length = length;
    else {
      options.numQuestions = numQuestions;
      options.difficulty = difficulty;
    }
    if (type === 'EXAM') options.questionTypes = questionTypes;
    onGenerate(type, options);
  };

  return (
    <section className="card">
      <h2>Generar</h2>
      <div className="tabs">
        {(Object.keys(LABELS) as OutputType[]).map((t) => (
          <button key={t} className={t === type ? 'active' : ''} onClick={() => setType(t)}>
            {LABELS[t]}
          </button>
        ))}
      </div>

      <div className="row" style={{ marginBottom: 12 }}>
        {type === 'SUMMARY' ? (
          <label>
            Extensión{' '}
            <select value={length} onChange={(e) => setLength(e.target.value as typeof length)}>
              <option value="breve">Breve</option>
              <option value="normal">Normal</option>
              <option value="detallado">Detallado</option>
            </select>
          </label>
        ) : (
          <>
            <label>
              Preguntas{' '}
              <input
                type="number"
                min={3}
                max={50}
                value={numQuestions}
                onChange={(e) => setNumQuestions(Number(e.target.value))}
                style={{ width: 80 }}
              />
            </label>
            <label>
              Dificultad{' '}
              <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)}>
                <option value="facil">Fácil</option>
                <option value="media">Media</option>
                <option value="dificil">Difícil</option>
                <option value="mixta">Mixta</option>
              </select>
            </label>
          </>
        )}
      </div>

      {type === 'EXAM' && (
        <div className="row" style={{ marginBottom: 12 }}>
          {(Object.keys(QT_LABELS) as QuestionType[]).map((qt) => (
            <label key={qt} className="option">
              <input type="checkbox" checked={questionTypes.includes(qt)} onChange={() => toggleQT(qt)} />
              {QT_LABELS[qt]}
            </label>
          ))}
        </div>
      )}

      <textarea
        placeholder="Enfoque opcional (ej. solo los capítulos 3 y 4, o énfasis en fechas y definiciones)"
        value={focus}
        onChange={(e) => setFocus(e.target.value)}
      />

      <div className="row" style={{ marginTop: 12 }}>
        <button onClick={submit} disabled={busy || (type === 'EXAM' && questionTypes.length === 0)}>
          {busy ? 'Generando… (puede tardar un minuto)' : `Generar ${LABELS[type].toLowerCase()}`}
        </button>
      </div>
    </section>
  );
}
