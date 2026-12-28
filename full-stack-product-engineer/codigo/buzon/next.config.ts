import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from "next/constants.js";
import { comprobarDespliegue } from "./shared/despliegue.ts";
import { entornoServidor } from "./shared/env.ts";

// Las dos direcciones de PostHog en la UE. Se pueden cambiar por variable de entorno para probar
// contra un servidor simulado; sin variable, son las de la región de Frankfurt.
const ingesta = process.env.POSTHOG_HOST ?? "https://eu.i.posthog.com";
const recursos = process.env.POSTHOG_ASSETS_HOST ?? "https://eu-assets.i.posthog.com";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Las rutas de PostHog acaban en barra (/e/, /flags/): sin esto, Next.js responde un 308 a cada una.
  skipTrailingSlashRedirect: true,
  // Las reglas se evalúan en orden: los ficheros estáticos van antes que la regla general.
  async rewrites() {
    return [
      { source: "/rlx/static/:path*", destination: `${recursos}/static/:path*` },
      { source: "/rlx/array/:path*", destination: `${recursos}/array/:path*` },
      { source: "/rlx/:path*", destination: `${ingesta}/:path*` },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// `next build` y `next typegen` cargan este fichero en la misma fase: los dos validan el entorno.
function validarEntorno(fase: string): void {
  if (fase === PHASE_PRODUCTION_BUILD || fase === PHASE_DEVELOPMENT_SERVER) {
    entornoServidor();
    comprobarDespliegue();
  }
}

export default function config(fase: string): NextConfig {
  validarEntorno(fase);
  return withSentryConfig(nextConfig, {
    org: process.env.SENTRY_ORG,
    project: process.env.SENTRY_PROJECT,
    authToken: process.env.SENTRY_AUTH_TOKEN,
    silent: !process.env.CI,
    telemetry: false,
  });
}
