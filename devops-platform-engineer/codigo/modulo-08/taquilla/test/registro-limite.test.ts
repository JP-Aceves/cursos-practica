import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { beforeAll, expect, it } from 'vitest';
import { CLAVE, crearAppDePrueba } from '../soporte/ayuda.ts';
import type { App } from '../soporte/ayuda.ts';

let app: App;
beforeAll(async () => {
  app = await crearAppDePrueba({ limiteDeRegistro: { limit: 2, windowMs: 60_000, prefijo: randomUUID() } });
});

it('el tercer registro seguido desde una IP recibe 429', async () => {
  const estados: number[] = [];
  for (let i = 0; i < 3; i++) {
    const r = await request(app).post('/auth/registro').send({ email: `r${i}@example.com`, contrasena: CLAVE });
    estados.push(r.status);
  }
  expect(estados).toEqual([201, 201, 429]);
});
