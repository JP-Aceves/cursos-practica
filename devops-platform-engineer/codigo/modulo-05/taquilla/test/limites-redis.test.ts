import { createHash, randomUUID } from 'node:crypto';
import { beforeAll, expect, it } from 'vitest';
import { AlmacenRedisDeLimites } from '../src/auth/almacen-limites.ts';
import { conectarRedis, redisCache } from '../src/redis.ts';

beforeAll(async () => { await conectarRedis(); });

const sufijo = randomUUID(); // cada ejecución usa claves nuevas: los contadores duran una ventana
const clave = (texto: string) => `rl:prueba:${createHash('sha256').update(texto + sufijo).digest('base64url').slice(0, 22)}`;

function almacen(ventanaMs = 60_000) {
  const a = new AlmacenRedisDeLimites(redisCache!, 'prueba');
  a.init({ windowMs: ventanaMs } as never);
  return a;
}

it('200 incrementos a la vez cuentan 200 y la clave caduca', async () => {
  const a = almacen();
  const respuestas = await Promise.all(Array.from({ length: 200 }, () => a.increment('x' + sufijo)));
  expect(respuestas.map((r) => r.totalHits).sort((p, q) => p - q)).toEqual(Array.from({ length: 200 }, (_, i) => i + 1));
  const ttl = await redisCache!.pTTL(clave('x'));
  expect(ttl).toBeGreaterThan(0);
  expect(ttl).toBeLessThanOrEqual(60_000);
});

it('una clave sin caducidad (el hueco de INCR y EXPIRE) se cura al incrementar', async () => {
  await redisCache!.set(clave('huerfana'), '5'); // lo que deja un proceso que cae entre INCR y EXPIRE
  const r = await almacen().increment('huerfana' + sufijo);
  expect(r.totalHits).toBe(6);
  expect(await redisCache!.pTTL(clave('huerfana'))).toBeGreaterThan(0);
});

it('decrementar una clave caducada no la crea en -1', async () => {
  await almacen().decrement('caducada' + sufijo);
  expect(await redisCache!.exists(clave('caducada'))).toBe(0);
});

it('la ventana se reinicia al caducar', async () => {
  const a = almacen(300);
  await a.increment('corta' + sufijo);
  await a.increment('corta' + sufijo);
  await new Promise((ok) => setTimeout(ok, 400));
  expect((await a.increment('corta' + sufijo)).totalHits).toBe(1);
});
