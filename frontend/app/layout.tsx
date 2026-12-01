import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'Estudia IA',
  description: 'Resúmenes, guías de preguntas y exámenes a partir de tus documentos',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <div className="container">
          <header className="top">
            <h1>
              <Link href="/">Estudia IA</Link>
            </h1>
            <span className="muted">Sube tus documentos y estudia</span>
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
