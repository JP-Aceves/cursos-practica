import { defineConfig } from 'vitest/config';
import base from '../../vitest.config.ts';

export default defineConfig({
  root: new URL('../..', import.meta.url).pathname,
  test: {
    ...base.test,
    include: ['experimentos/cobertura/*.test.ts'],
    coverage: { provider: 'v8', include: ['src/trabajos/informe.ts'], reporter: ['text'] },
  },
});
