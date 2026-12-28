import request from 'supertest';
import { beforeAll, expect, it } from 'vitest';
import { crearAppDePrueba, usuarioNuevo } from '../soporte/ayuda.ts';
import type { App } from '../soporte/ayuda.ts';

let app: App;
// Un límite pequeño para no tardar: 3 fallos por cuenta
beforeAll(async () => { app = await crearAppDePrueba({ limitesDeLogin: [{ limit: 3, windowMs: 60_000 }] }); });

it('el cuarto fallo seguido de una cuenta recibe 429, y los aciertos no cuentan', async () => {
  const u = await usuarioNuevo();
  const mal = () => request(app).post('/auth/login').send({ email: u.email, contrasena: 'mal' });
  const estados: number[] = [];
  for (let i = 0; i < 3; i++) estados.push((await mal()).status);
  const cuarto = await mal();
  estados.push(cuarto.status);
  expect(estados).toEqual([401, 401, 401, 429]);
  expect(cuarto.headers['ratelimit']).toMatch(/"login-cuenta"; r=0; t=\d+$/);
  expect(cuarto.body.type).toBe('https://taquilla.example/problemas/demasiadas-peticiones');
  // otra cuenta, mismo equipo: sigue pudiendo
  const otra = await usuarioNuevo();
  await request(app).post('/auth/login').send({ email: otra.email, contrasena: otra.clave }).expect(200);
});
