import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { pool } from '../src/db.ts';
import { arrancar, Cliente, usuarioNuevo } from '../soporte/ayuda.ts';

let api: Awaited<ReturnType<typeof arrancar>>;
// Los límites por cuenta e IP altos y el de correo en 3: así solo salta el de correo
before(async () => {
  const alto = { limit: 1000, windowMs: 60_000 };
  api = await arrancar({ limitesDeLogin: [alto, alto, { limit: 3, windowMs: 60_000 }] });
});
after(async () => { await api.cerrar(); await pool.end(); });

test('el límite por correo frena los fallos de un correo y no toca a otro', async () => {
  const u = await usuarioNuevo();
  const c = new Cliente(api.url);
  const estados: number[] = [];
  for (let i = 0; i < 4; i++) estados.push((await c.pedir('POST', '/auth/login', { email: u.email, contrasena: 'mal' })).status);
  assert.deepEqual(estados, [401, 401, 401, 429]);
  const cuarto = await c.pedir('POST', '/auth/login', { email: u.email, contrasena: 'mal' });
  assert.match(cuarto.cabeceras.get('ratelimit') ?? '', /"login-correo"; r=0/);
  const otra = await usuarioNuevo();
  assert.equal((await c.pedir('POST', '/auth/login', { email: otra.email, contrasena: otra.clave })).status, 200);
});
