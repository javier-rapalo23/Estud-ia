'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { ExamAttempt, PublicExam, QuestionResult } from '@/lib/types';

type Answer = number | boolean | string;

function formatGiven(r: QuestionResult, options?: string[]) {
  if (r.given === null || r.given === undefined || r.given === '') return 'Sin responder';
  if (typeof r.given === 'number' && options) return options[r.given] ?? String(r.given);
  if (typeof r.given === 'boolean') return r.given ? 'Verdadero' : 'Falso';
  return String(r.given);
}

export default function ExamPage() {
  const { id } = useParams<{ id: string }>();
  const [exam, setExam] = useState<PublicExam | null>(null);
  const [studySetId, setStudySetId] = useState<string>('');
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [attempt, setAttempt] = useState<ExamAttempt | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getOutput(id)
      .then((o) => {
        if (o.type !== 'EXAM') throw new Error('Este resultado no es un examen');
        setExam(o.content);
        setStudySetId(o.studySetId);
      })
      .catch((e) => setError(e.message));
  }, [id]);

  const set = (qid: string, value: Answer) => setAnswers((a) => ({ ...a, [qid]: value }));

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      setAttempt(await api.submitAttempt(id, answers));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const retry = () => {
    setAttempt(null);
    setAnswers({});
  };

  if (!exam) return <p className="muted">{error || 'Cargando examen…'}</p>;

  const answered = Object.keys(answers).length;
  const resultsById = new Map(attempt?.results.map((r) => [r.id, r]));

  return (
    <>
      {studySetId && (
        <p>
          <Link href={`/sets/${studySetId}`}>← Volver al set</Link>
        </p>
      )}

      <section className="card">
        <h2>{exam.title}</h2>
        <p className="muted">{exam.instructions}</p>
        {attempt && (
          <div className="row">
            <span className="score">
              {attempt.score} / {attempt.maxScore}
            </span>
            <span className="muted grow">
              {Math.round((attempt.score / attempt.maxScore) * 100)}% ·{' '}
              {attempt.results.filter((r) => r.correct).length} de {attempt.results.length} correctas
            </span>
            <button className="secondary" onClick={retry}>
              Intentar de nuevo
            </button>
          </div>
        )}
      </section>

      <section className="card">
        {exam.questions.map((q, i) => {
          const r = resultsById.get(q.id);
          return (
            <div key={q.id} className={`question ${r ? (r.correct ? 'result-ok' : 'result-bad') : ''}`}>
              <div className="row">
                <strong className="grow">
                  {i + 1}. {q.prompt}
                </strong>
                <span className="badge">
                  {q.points} pt{q.points !== 1 ? 's' : ''}
                </span>
              </div>

              {q.type === 'multiple_choice' &&
                q.options?.map((opt, idx) => (
                  <label key={idx} className="option">
                    <input
                      type="radio"
                      name={q.id}
                      disabled={!!attempt}
                      checked={answers[q.id] === idx}
                      onChange={() => set(q.id, idx)}
                    />
                    {String.fromCharCode(97 + idx)}) {opt}
                  </label>
                ))}

              {q.type === 'true_false' &&
                [true, false].map((v) => (
                  <label key={String(v)} className="option">
                    <input
                      type="radio"
                      name={q.id}
                      disabled={!!attempt}
                      checked={answers[q.id] === v}
                      onChange={() => set(q.id, v)}
                    />
                    {v ? 'Verdadero' : 'Falso'}
                  </label>
                ))}

              {q.type === 'short_answer' && (
                <textarea
                  disabled={!!attempt}
                  value={(answers[q.id] as string) ?? ''}
                  onChange={(e) => set(q.id, e.target.value)}
                  placeholder="Escribe tu respuesta"
                />
              )}

              {r && (
                <div style={{ marginTop: 8 }}>
                  <div>
                    <strong>{r.correct ? '✓ Correcta' : '✗ Incorrecta'}</strong>{' '}
                    <span className="muted">
                      ({r.earned}/{r.points})
                    </span>
                  </div>
                  <div className="muted">Tu respuesta: {formatGiven(r, q.options)}</div>
                  {!r.correct && <div>Respuesta correcta: {r.expected}</div>}
                  {r.feedback && <div>Comentario: {r.feedback}</div>}
                  <div className="muted">{r.explanation}</div>
                </div>
              )}
            </div>
          );
        })}
      </section>

      {!attempt && (
        <div className="row">
          <button onClick={submit} disabled={busy || answered === 0}>
            {busy ? 'Calificando…' : 'Enviar respuestas'}
          </button>
          <span className="muted">
            {answered} de {exam.questions.length} respondidas
          </span>
        </div>
      )}
      {error && <p className="error">{error}</p>}
    </>
  );
}
