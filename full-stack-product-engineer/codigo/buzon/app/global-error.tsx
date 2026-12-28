'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';

export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="es">
      <body>
        <h1>Algo ha fallado</h1>
        <p>El error ya está registrado. Recarga la página.</p>
      </body>
    </html>
  );
}
