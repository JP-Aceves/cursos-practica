import { beforeAll, expect, it } from 'vitest';
import { almacenDeRedis } from '../src/auth/sesiones-redis.ts';
import { conectarRedis, redisDatos } from '../src/redis.ts';
import { usuarioNuevo } from '../soporte/ayuda.ts';

beforeAll(async () => { await conectarRedis(); });

it('crear y leer: la sesión devuelve el usuario y no guarda el secreto', async () => {
  const sesiones = almacenDeRedis(redisDatos!);
  const u = await usuarioNuevo();
  const token = await sesiones.crear(u.id);
  const [id, secreto] = token.split('.');
  expect((await sesiones.leer(token))?.email).toBe(u.email);
  const guardado = JSON.stringify(await redisDatos!.hGetAll(`sesion:${id}`));
  expect(guardado).not.toContain(secreto);
  expect(await sesiones.leer(`${id}.${'A'.repeat(43)}`)).toBeUndefined();
});

it('la inactividad caduca la sesión y cada uso la renueva', async () => {
  const sesiones = almacenDeRedis(redisDatos!, 600, 60_000);
  const u = await usuarioNuevo();
  const token = await sesiones.crear(u.id);
  for (let i = 0; i < 3; i++) {
    await new Promise((ok) => setTimeout(ok, 350));
    expect(await sesiones.leer(token), `uso ${i + 1}`).toBeTruthy();
  }
  await new Promise((ok) => setTimeout(ok, 800));
  expect(await sesiones.leer(token)).toBeUndefined();
});

it('la caducidad absoluta corta aunque se use sin parar', async () => {
  const sesiones = almacenDeRedis(redisDatos!, 5_000, 900);
  const u = await usuarioNuevo();
  const token = await sesiones.crear(u.id);
  await new Promise((ok) => setTimeout(ok, 500));
  expect(await sesiones.leer(token)).toBeTruthy();
  await new Promise((ok) => setTimeout(ok, 500));
  expect(await sesiones.leer(token)).toBeUndefined();
});

it('cerrarLasDemas deja solo la que se conserva', async () => {
  const sesiones = almacenDeRedis(redisDatos!);
  const u = await usuarioNuevo();
  const [a, b, c] = [await sesiones.crear(u.id), await sesiones.crear(u.id), await sesiones.crear(u.id)];
  await sesiones.cerrarLasDemas(u.id, b.split('.')[0]!);
  expect([Boolean(await sesiones.leer(a)), Boolean(await sesiones.leer(b)), Boolean(await sesiones.leer(c))]).toEqual([false, true, false]);
  await sesiones.cerrar(b.split('.')[0]!);
  expect(await sesiones.leer(b)).toBeUndefined();
});
