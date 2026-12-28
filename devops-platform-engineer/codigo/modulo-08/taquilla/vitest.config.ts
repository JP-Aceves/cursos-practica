import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    globalSetup: ['soporte/global.ts'],
    setupFiles: ['soporte/entorno.ts'],
    hookTimeout: 60_000, // la primera vez Docker baja las imágenes
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      // procesos que arrancan solos
      exclude: ['src/server.ts', 'src/worker.ts'],
      reporter: ['text', 'html'],
      thresholds: { lines: 70 },
    },
  },
});
