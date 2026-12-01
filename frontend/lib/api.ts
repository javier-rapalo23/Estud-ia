import type { ExamAttempt, GenerateOptions, Output, OutputType, StudySet, StudySetListItem } from './types';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, init);
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `Error ${res.status}`);
  return data as T;
}

const json = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

function filesForm(files: File[], title?: string) {
  const fd = new FormData();
  files.forEach((f) => fd.append('files', f));
  if (title) fd.append('title', title);
  return fd;
}

export const api = {
  listSets: () => request<StudySetListItem[]>('/api/study-sets'),
  getSet: (id: string) => request<StudySet>(`/api/study-sets/${id}`),
  createSet: (files: File[], title?: string) =>
    request<StudySet>('/api/study-sets', { method: 'POST', body: filesForm(files, title) }),
  addDocuments: (id: string, files: File[]) =>
    request<{ added: number }>(`/api/study-sets/${id}/documents`, { method: 'POST', body: filesForm(files) }),
  deleteDocument: (id: string, docId: string) =>
    request<void>(`/api/study-sets/${id}/documents/${docId}`, { method: 'DELETE' }),
  deleteSet: (id: string) => request<void>(`/api/study-sets/${id}`, { method: 'DELETE' }),
  generate: (id: string, type: OutputType, options: GenerateOptions) =>
    request<Output>(`/api/study-sets/${id}/generate`, json({ type, options })),
  getOutput: (id: string) => request<Output>(`/api/outputs/${id}`),
  deleteOutput: (id: string) => request<void>(`/api/outputs/${id}`, { method: 'DELETE' }),
  submitAttempt: (outputId: string, answers: Record<string, number | boolean | string>) =>
    request<ExamAttempt>(`/api/outputs/${outputId}/attempts`, json({ answers })),
};
