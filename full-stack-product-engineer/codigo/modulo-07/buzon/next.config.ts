import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from "next/constants.js";
import { comprobarDespliegue } from "./shared/despliegue.ts";
import { entornoServidor } from "./shared/env.ts";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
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
