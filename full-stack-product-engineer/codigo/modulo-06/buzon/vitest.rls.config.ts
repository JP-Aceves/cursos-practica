import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

// `npm run test:rls` necesita la pila local en marcha y las claves en `.env.local`.
if (existsSync('.env.local')) process.loadEnvFile('.env.local');

export default defineConfig({
  test: { include: ['tests/rls/**/*.test.ts'], fileParallelism: false },
});
