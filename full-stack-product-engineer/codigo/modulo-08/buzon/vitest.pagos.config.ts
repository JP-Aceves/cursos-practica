import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

// `npm run test:pagos` necesita la pila local de Supabase, stripe-mock en STRIPE_MOCK_URL y `.env.local`.
if (existsSync('.env.local')) process.loadEnvFile('.env.local');

export default defineConfig({
  test: { include: ['tests/pagos/**/*.test.ts'], fileParallelism: false, testTimeout: 30_000 },
});
