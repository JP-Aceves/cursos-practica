import request from 'supertest';
import { expect, it } from 'vitest';
import { app } from './app.ts';

it('responde en /health', async () => {
  const res = await request(app).get('/health');
  expect(res.status).toBe(200);
});
