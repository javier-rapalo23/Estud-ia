'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { FileDropzone } from '@/components/FileDropzone';
import { GeneratePanel } from '@/components/GeneratePanel';
import { QuestionGuideView, SummaryView } from '@/components/OutputViews';
import { api } from '@/lib/api';
import type { GenerateOptions, Output, OutputType, StudySet } from '@/lib/types';

const TYPE_LABEL: Record<OutputType, string> = {
  SUMMARY: 'Resumen',
  QUESTION_GUIDE: 'Guía de preguntas',
  EXAM: 'Examen',
};

export default function StudySetPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [set, setSet] = useState<StudySet | null>(null);
  const [selected, setSelected] = useState<Output | null>(null);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await api.getSet(id);
      setSet(data);
      return data;
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id]);

  useEffect(() => {
    load().then((data) => data?.outputs[0] && setSelected(data.outputs[0]));
  }, [load]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const generate = (type: OutputType, options: GenerateOptions) =>
    run(async () => {
      const output = await api.generate(id, type, options);
      await load();
      if (type === 'EXAM') router.push(`/exams/${output.id}`);
      else setSelected(output);
    });

  if (!set) return <p className="muted">{error || 'Cargando…'}</p>;

  return (
    <>
      <p>
        <Link href="/">← Volver</Link>
      </p>
      <h2>{set.title}</h2>

      <section className="card">
        <h2>Documentos ({set.documents.length})</h2>
        <ul className="plain">
          {set.documents.map((d) => (
            <li key={d.id}>
              <span>
                {d.filename}{' '}
                <span className="muted">({d.charCount.toLocaleString('es')} caracteres)</span>
              </span>
              <button
                className="danger"
                disabled={busy}
                onClick={() => run(async () => { await api.deleteDocument(id, d.id); await load(); })}
              >
                Eliminar
              </button>
            </li>
          ))}
        </ul>
        <details style={{ marginTop: 12 }}>
          <summary>Agregar más documentos</summary>
          <div style={{ marginTop: 12 }}>
            <FileDropzone files={newFiles} onChange={setNewFiles} />
            <button
              style={{ marginTop: 12 }}
              disabled={!newFiles.length || busy}
              onClick={() => run(async () => { await api.addDocuments(id, newFiles); setNewFiles([]); await load(); })}
            >
              Agregar
            </button>
          </div>
        </details>
      </section>

      <GeneratePanel onGenerate={generate} busy={busy} />
      {error && <p className="error">{error}</p>}

      {set.outputs.length > 0 && (
        <section className="card">
          <h2>Generados</h2>
          <div className="tabs" style={{ flexWrap: 'wrap' }}>
            {set.outputs.map((o) => (
              <button
                key={o.id}
                className={selected?.id === o.id ? 'active' : ''}
                onClick={() => (o.type === 'EXAM' ? router.push(`/exams/${o.id}`) : setSelected(o))}
              >
                {TYPE_LABEL[o.type]} · {new Date(o.createdAt).toLocaleString('es', { dateStyle: 'short', timeStyle: 'short' })}
              </button>
            ))}
          </div>
          {selected?.type === 'SUMMARY' && <SummaryView summary={selected.content} />}
          {selected?.type === 'QUESTION_GUIDE' && <QuestionGuideView guide={selected.content} />}
        </section>
      )}
    </>
  );
}
