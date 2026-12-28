// Necesita PostgreSQL (DATABASE_URL) y Redis (REDIS_URL).
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { almacenDeRedis } from '../src/auth/sesiones-redis.ts';
import { pool } from '../src/db.ts';
import { cerrarRedis, conectarRedis, redisDatos } from '../src/redis.ts';
import { usuarioNuevo } from '../soporte/ayuda.ts';

const hay = Boolean(process.env.DATABASE_URL && process.env.REDIS_URL);
before(async () => { if (hay) await conectarRedis(); });
after(async () => { await cerrarRedis(); await pool.end(); });

test('crear y leer: la sesión devuelve el usuario y no guarda el secreto', { skip: !hay }, async () => {
  const sesiones = almacenDeRedis(redisDatos!);
  const u = await usuarioNuevo();
  const token = await sesiones.crear(u.id);
  const [id, secreto] = token.split('.');
  assert.equal((await sesiones.leer(token))?.email, u.email);
  const guardado = JSON.stringify(await redisDatos!.hGetAll(`sesion:${id}`));
  assert.equal(guardado.includes(secreto!), false);
  assert.equal(await sesiones.leer(`${id}.${'A'.repeat(43)}`), undefined);
});

test('la inactividad caduca la sesión y cada uso la renueva', { skip: !hay }, async () => {
  const sesiones = almacenDeRedis(redisDatos!, 600, 60_000);
  const u = await usuarioNuevo();
  const token = await sesiones.crear(u.id);
  for (let i = 0; i < 3; i++) {
    await new Promise((ok) => setTimeout(ok, 350));
    assert.ok(await sesiones.leer(token), `uso ${i + 1}`);
  }
  await new Promise((ok) => setTimeout(ok, 800));
  assert.equal(await sesiones.leer(token), undefined);
});

test('la caducidad absoluta corta aunque se use sin parar', { skip: !hay }, async () => {
  const sesiones = almacenDeRedis(redisDatos!, 5_000, 900);
  const u = await usuarioNuevo();
  const token = await sesiones.crear(u.id);
  await new Promise((ok) => setTimeout(ok, 500));
  assert.ok(await sesiones.leer(token));
  await new Promise((ok) => setTimeout(ok, 500));
  assert.equal(await sesiones.leer(token), undefined);
});

test('cerrarLasDemas deja solo la que se conserva', { skip: !hay }, async () => {
  const sesiones = almacenDeRedis(redisDatos!);
  const u = await usuarioNuevo();
  const [a, b, c] = [await sesiones.crear(u.id), await sesiones.crear(u.id), await sesiones.crear(u.id)];
  await sesiones.cerrarLasDemas(u.id, b.split('.')[0]!);
  assert.deepEqual([Boolean(await sesiones.leer(a)), Boolean(await sesiones.leer(b)), Boolean(await sesiones.leer(c))], [false, true, false]);
  await sesiones.cerrar(b.split('.')[0]!);
  assert.equal(await sesiones.leer(b), undefined);
});
