import request from 'supertest';
import { beforeAll, expect, it } from 'vitest';
import { crearAppDePrueba, usuarioNuevo } from '../soporte/ayuda.ts';
import type { App } from '../soporte/ayuda.ts';

let app: App;
// Los límites por cuenta e IP altos y el de correo en 3: así solo salta el de correo
beforeAll(async () => {
  const alto = { limit: 1000, windowMs: 60_000 };
  app = await crearAppDePrueba({ limitesDeLogin: [alto, alto, { limit: 3, windowMs: 60_000 }] });
});

it('el límite por correo frena los fallos de un correo y no toca a otro', async () => {
  const u = await usuarioNuevo();
  const mal = () => request(app).post('/auth/login').send({ email: u.email, contrasena: 'mal' });
  const estados: number[] = [];
  for (let i = 0; i < 4; i++) estados.push((await mal()).status);
  expect(estados).toEqual([401, 401, 401, 429]);
  expect((await mal()).headers['ratelimit']).toMatch(/"login-correo"; r=0/);
  const otra = await usuarioNuevo();
  await request(app).post('/auth/login').send({ email: otra.email, contrasena: otra.clave }).expect(200);
});
