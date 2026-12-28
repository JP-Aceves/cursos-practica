import { defineConfig } from 'vitest/config';

// `npm test` solo corre los tests que no necesitan la pila de Supabase.
export default defineConfig({
  test: { include: ['shared/**/*.test.ts', 'lib/**/*.test.ts'] },
});
