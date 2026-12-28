// La misma configuración que la de verdad (una base por fichero, tablas vacías por test), sobre estos ficheros.
import { defineConfig } from 'vitest/config';
import base from '../../vitest.config.ts';

export default defineConfig({
  root: new URL('../..', import.meta.url).pathname,
  test: { ...base.test, include: ['experimentos/inestable/*.test.ts'] },
});
