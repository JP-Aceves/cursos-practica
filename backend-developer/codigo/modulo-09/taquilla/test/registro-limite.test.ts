import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { pool } from '../src/db.ts';
import { arrancar, Cliente, CLAVE } from '../soporte/ayuda.ts';

let api: Awaited<ReturnType<typeof arrancar>>;
before(async () => { api = await arrancar({ limiteDeRegistro: { limit: 2, windowMs: 60_000, prefijo: randomUUID() } }); });
after(async () => { await api.cerrar(); await pool.end(); });

test('el tercer registro seguido desde una IP recibe 429', async () => {
  const c = new Cliente(api.url);
  const estados: number[] = [];
  for (let i = 0; i < 3; i++) {
    estados.push((await c.pedir('POST', '/auth/registro', { email: `r${Date.now()}${i}@example.com`, contrasena: CLAVE })).status);
  }
  assert.deepEqual(estados, [201, 201, 429]);
});
