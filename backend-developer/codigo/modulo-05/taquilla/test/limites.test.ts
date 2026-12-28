import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { pool } from '../src/db.ts';
import { arrancar, Cliente, usuarioNuevo } from '../soporte/ayuda.ts';

let api: Awaited<ReturnType<typeof arrancar>>;
// Un límite pequeño para no tardar: 3 fallos por cuenta
before(async () => { api = await arrancar({ limitesDeLogin: [{ limit: 3, windowMs: 60_000 }] }); });
after(async () => { await api.cerrar(); await pool.end(); });

test('el cuarto fallo seguido de una cuenta recibe 429, y los aciertos no cuentan', async () => {
  const u = await usuarioNuevo();
  const c = new Cliente(api.url);
  const estados: number[] = [];
  for (let i = 0; i < 3; i++) estados.push((await c.pedir('POST', '/auth/login', { email: u.email, contrasena: 'mal' })).status);
  const cuarto = await c.pedir('POST', '/auth/login', { email: u.email, contrasena: 'mal' });
  estados.push(cuarto.status);
  assert.deepEqual(estados, [401, 401, 401, 429]);
  assert.match(cuarto.cabeceras.get('ratelimit') ?? '', /^"login-cuenta"; r=0; t=\d+$/);
  assert.equal(cuarto.cuerpo.type, 'https://taquilla.example/problemas/demasiadas-peticiones');
  // otra cuenta, mismo equipo: sigue pudiendo
  const otra = await usuarioNuevo();
  assert.equal((await c.pedir('POST', '/auth/login', { email: otra.email, contrasena: otra.clave })).status, 200);
});
