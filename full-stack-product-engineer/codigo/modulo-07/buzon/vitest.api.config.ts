import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

// `npm run test:api` necesita la pila local en marcha y las claves en `.env.local`.
if (existsSync('.env.local')) process.loadEnvFile('.env.local');

export default defineConfig({
  test: { include: ['tests/api/**/*.test.ts'], fileParallelism: false, testTimeout: 30_000 },
});
