'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { FileDropzone } from '@/components/FileDropzone';
import { api } from '@/lib/api';
import type { StudySetListItem } from '@/lib/types';

export default function HomePage() {
  const router = useRouter();
  const [sets, setSets] = useState<StudySetListItem[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.listSets().then(setSets).catch((e) => setError(e.message));
  }, []);

  const create = async () => {
    setLoading(true);
    setError('');
    try {
      const set = await api.createSet(files, title || undefined);
      router.push(`/sets/${set.id}`);
    } catch (e) {
      setError((e as Error).message);
      setLoading(false);
    }
  };

  return (
    <>
      <section className="card">
        <h2>Nuevo set de estudio</h2>
        <div className="row" style={{ marginBottom: 12 }}>
          <input
            type="text"
            className="grow"
            placeholder="Título (opcional, ej. Biología – Parcial 2)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <FileDropzone files={files} onChange={setFiles} />
        <div className="row" style={{ marginTop: 12 }}>
          <button disabled={!files.length || loading} onClick={create}>
            {loading ? 'Procesando archivos…' : 'Subir y continuar'}
          </button>
        </div>
        {error && <p className="error">{error}</p>}
      </section>

      <section className="card">
        <h2>Mis sets</h2>
        {sets.length === 0 ? (
          <p className="muted">Todavía no hay sets. Sube tus primeros documentos arriba.</p>
        ) : (
          <ul className="plain">
            {sets.map((s) => (
              <li key={s.id}>
                <Link href={`/sets/${s.id}`}>{s.title}</Link>
                <span className="muted">
                  {s._count.documents} doc · {s._count.outputs} generados ·{' '}
                  {new Date(s.createdAt).toLocaleDateString('es')}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
