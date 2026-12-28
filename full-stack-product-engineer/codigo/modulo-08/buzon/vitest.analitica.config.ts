import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

// `npm run test:analitica` necesita la pila local de Supabase y `.env.local`. No necesita Stripe ni PostHog.
if (existsSync('.env.local')) process.loadEnvFile('.env.local');

export default defineConfig({
  test: { include: ['tests/analitica/**/*.test.ts'], fileParallelism: false, testTimeout: 30_000 },
});
