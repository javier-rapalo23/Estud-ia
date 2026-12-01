'use client';

import { useRef, useState } from 'react';

const ACCEPT = '.pdf,.docx,.txt,.md';

export function FileDropzone({ files, onChange }: { files: File[]; onChange: (files: File[]) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [active, setActive] = useState(false);

  const add = (list: FileList | null) => {
    if (!list) return;
    const incoming = Array.from(list).filter((f) => /\.(pdf|docx|txt|md)$/i.test(f.name));
    onChange([...files, ...incoming].slice(0, 10));
  };

  return (
    <div>
      <div
        className={`dropzone ${active ? 'active' : ''}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setActive(true);
        }}
        onDragLeave={() => setActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setActive(false);
          add(e.dataTransfer.files);
        }}
      >
        <strong>Arrastra tus archivos aquí</strong> o haz clic para elegirlos
        <div className="muted">PDF, Word (.docx), TXT o Markdown · hasta 10 archivos</div>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          multiple
          hidden
          onChange={(e) => {
            add(e.target.files);
            e.target.value = '';
          }}
        />
      </div>
      {files.length > 0 && (
        <ul className="plain" style={{ marginTop: 12 }}>
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`}>
              <span>
                {f.name} <span className="muted">({(f.size / 1024).toFixed(0)} KB)</span>
              </span>
              <button className="secondary" type="button" onClick={() => onChange(files.filter((_, j) => j !== i))}>
                Quitar
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
