import * as Sentry from '@sentry/nextjs';
import posthog from 'posthog-js';

// Sentry (módulo 07, clase 04): sin DSN queda apagado.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

Sentry.init({
  dsn,
  enabled: Boolean(dsn),
  environment: process.env.NEXT_PUBLIC_ENTORNO ?? 'development',
  tracesSampleRate: process.env.NEXT_PUBLIC_ENTORNO === 'production' ? 0.1 : 1.0,
  dataCollection: { userInfo: false },
});

// Next.js ejecuta este fichero en el navegador antes de que la aplicación arranque.
// Sin token (desarrollo, CI) no se inicia nada y el resto del código no envía eventos.
const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;

if (token) {
  posthog.init(token, {
    api_host: '/rlx', // la ruta del proxy inverso de next.config.ts
    ui_host: 'https://eu.posthog.com',
    defaults: '2026-08-30', // el valor que daba la guía de Next.js de PostHog el 22 nov 2026
    cookieless_mode: 'on_reject', // nada se captura hasta que la persona decide
    advanced_disable_flags: true, // los flags se evalúan en el servidor: el navegador no los pide
  });
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
