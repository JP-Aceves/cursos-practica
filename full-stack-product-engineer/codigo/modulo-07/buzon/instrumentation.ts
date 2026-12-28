import * as Sentry from '@sentry/nextjs';

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('./sentry.server.config');
  }
}

// Errores de Server Components, Route Handlers, Server Actions y proxy.ts.
export const onRequestError = Sentry.captureRequestError;
