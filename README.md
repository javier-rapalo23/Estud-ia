# Estudia IA

Sube documentos (PDF, DOCX, TXT, MD) y genera **resúmenes**, **guías de preguntas** y **exámenes** que se califican automáticamente, todo basado únicamente en el contenido de tus archivos.

```
estudia-ia/
├── backend/    Express 5 + Prisma (PostgreSQL) + Claude API  → Railway
└── frontend/   Next.js 15 (App Router)                      → Vercel
```

## Flujo

1. **Subir** archivos → el backend extrae el texto (`pdf-parse`, `mammoth`) y lo guarda en un *set de estudio*.
2. **Generar** → arma el contexto con todos los documentos del set y pide a Claude un JSON que se valida con Zod.
   - Si el texto total supera `MAX_CONTEXT_CHARS`, primero lo condensa por partes (map‑reduce) y genera desde esas notas.
3. **Examen** → se guarda con respuestas en BD, pero la API solo entrega la versión sin respuestas.
4. **Calificar** → opción múltiple y V/F se califican localmente; las de respuesta corta las califica la IA en una sola llamada (con crédito parcial y retroalimentación).

## Arranque local

```bash
# Backend
cd backend
cp .env.example .env          # pon DATABASE_URL y ANTHROPIC_API_KEY
npm install
npx prisma migrate dev --name init
npm run dev                   # http://localhost:4000

# Frontend
cd ../frontend
cp .env.example .env.local
npm install
npm run dev                   # http://localhost:3000
```

## API

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/study-sets` | Crear set (multipart: `files[]`, `title?`) |
| GET | `/api/study-sets` | Listar sets |
| GET | `/api/study-sets/:id` | Detalle con documentos y generados |
| POST | `/api/study-sets/:id/documents` | Agregar archivos |
| DELETE | `/api/study-sets/:id/documents/:docId` | Quitar documento |
| POST | `/api/study-sets/:id/generate` | `{ type: "SUMMARY" \| "QUESTION_GUIDE" \| "EXAM", options }` |
| GET | `/api/outputs/:id` | Obtener generado (examen sin respuestas) |
| POST | `/api/outputs/:id/attempts` | `{ answers: { q1: 2, q2: true, q3: "texto" } }` → calificación |
| GET | `/api/outputs/:id/attempts` | Historial de intentos |

`options`: `numQuestions` (3–50), `difficulty` (`facil|media|dificil|mixta`), `questionTypes` (`multiple_choice|true_false|short_answer`), `length` (`breve|normal|detallado`, para resumen), `focus` (texto libre).

## Despliegue

- **Railway (backend):** root `backend/`, build `npm run build`, start `npm start` (corre `prisma migrate deploy`). Variables: `DATABASE_URL`, `ANTHROPIC_API_KEY`, `AI_MODEL`, `CORS_ORIGIN` (dominio de Vercel).
- **Vercel (frontend):** root `frontend/`, variable `NEXT_PUBLIC_API_URL` = URL pública de Railway.
- Al crear el primer migration en local, sube la carpeta `prisma/migrations` al repo.

## Siguientes pasos sugeridos

- **OCR** para PDFs escaneados (hoy responden 422 con un mensaje claro; el punto de enganche está en `services/extract.ts`).
- **Cola de trabajos** (BullMQ + Redis en Railway) para generaciones largas, en vez de esperar la petición HTTP.
- **Autenticación** (usuarios dueños de sus sets) y límites de uso por usuario.
- **Flashcards** y exportar resumen/examen a PDF.
- Guardar el archivo original en S3/R2 si necesitas volver a descargarlo.
