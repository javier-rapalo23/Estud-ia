'use client';

import { useState } from 'react';
import type { QuestionGuide, Summary } from '@/lib/types';

export function SummaryView({ summary }: { summary: Summary }) {
  return (
    <div>
      <h3>{summary.title}</h3>
      <p>{summary.overview}</p>
      <h4>Ideas clave</h4>
      <ul>
        {summary.keyPoints.map((p, i) => (
          <li key={i}>{p}</li>
        ))}
      </ul>
      {summary.sections.map((s, i) => (
        <div key={i}>
          <h4>{s.heading}</h4>
          <p style={{ whiteSpace: 'pre-line' }}>{s.content}</p>
        </div>
      ))}
      {summary.glossary.length > 0 && (
        <>
          <h4>Glosario</h4>
          <dl>
            {summary.glossary.map((g, i) => (
              <div key={i} style={{ marginBottom: 8 }}>
                <dt>
                  <strong>{g.term}</strong>
                </dt>
                <dd style={{ marginLeft: 16 }}>{g.definition}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </div>
  );
}

export function QuestionGuideView({ guide }: { guide: QuestionGuide }) {
  const [showAll, setShowAll] = useState(false);
  return (
    <div>
      <div className="row">
        <h3 className="grow">{guide.title}</h3>
        <button className="secondary" onClick={() => setShowAll((v) => !v)}>
          {showAll ? 'Ocultar respuestas' : 'Mostrar todas las respuestas'}
        </button>
      </div>
      {guide.questions.map((q, i) => (
        <div className="question" key={i}>
          <div className="row">
            <strong className="grow">
              {i + 1}. {q.question}
            </strong>
            <span className="badge">{q.topic}</span>
            <span className="badge">{q.difficulty}</span>
          </div>
          <details open={showAll} key={String(showAll)}>
            <summary className="muted">Respuesta</summary>
            <p style={{ whiteSpace: 'pre-line' }}>{q.answer}</p>
            {q.source && <p className="muted">Fuente: {q.source}</p>}
          </details>
        </div>
      ))}
    </div>
  );
}
