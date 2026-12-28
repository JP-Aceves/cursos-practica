// Una configuración a propósito mal hecha: todos los ficheros comparten UNA base y nadie la vacía.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: new URL('../..', import.meta.url).pathname,
  test: {
    include: ['experimentos/inestable/*.test.ts'],
    globalSetup: ['soporte/global.ts'],
    setupFiles: ['experimentos/inestable/compartida.ts'],
    hookTimeout: 60_000,
  },
});
