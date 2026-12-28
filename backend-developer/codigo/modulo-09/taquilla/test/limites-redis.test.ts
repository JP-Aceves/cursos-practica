// Necesita Redis (REDIS_URL).
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createHash, randomUUID } from 'node:crypto';
import { AlmacenRedisDeLimites } from '../src/auth/almacen-limites.ts';
import { cerrarRedis, conectarRedis, redisCache } from '../src/redis.ts';

const hay = Boolean(process.env.REDIS_URL);
before(async () => {
  if (!hay) return;
  await conectarRedis();
});
after(async () => { await cerrarRedis(); });

const sufijo = randomUUID(); // cada ejecución usa claves nuevas: los contadores duran una ventana
const clave = (texto: string) => `rl:prueba:${createHash('sha256').update(texto + sufijo).digest('base64url').slice(0, 22)}`;

function almacen(ventanaMs = 60_000) {
  const a = new AlmacenRedisDeLimites(redisCache!, 'prueba');
  a.init({ windowMs: ventanaMs } as never);
  return a;
}

test('200 incrementos a la vez cuentan 200 y la clave caduca', { skip: !hay }, async () => {
  const a = almacen();
  const respuestas = await Promise.all(Array.from({ length: 200 }, () => a.increment('x' + sufijo)));
  assert.deepEqual(respuestas.map((r) => r.totalHits).sort((p, q) => p - q), Array.from({ length: 200 }, (_, i) => i + 1));
  const ttl = await redisCache!.pTTL(clave('x'));
  assert.ok(ttl > 0 && ttl <= 60_000);
});

test('una clave sin caducidad (el hueco de INCR y EXPIRE) se cura al incrementar', { skip: !hay }, async () => {
  await redisCache!.set(clave('huerfana'), '5'); // lo que deja un proceso que cae entre INCR y EXPIRE
  const r = await almacen().increment('huerfana' + sufijo);
  assert.equal(r.totalHits, 6);
  assert.ok((await redisCache!.pTTL(clave('huerfana'))) > 0);
});

test('decrementar una clave caducada no la crea en -1', { skip: !hay }, async () => {
  await almacen().decrement('caducada' + sufijo);
  assert.equal(await redisCache!.exists(clave('caducada')), 0);
});

test('la ventana se reinicia al caducar', { skip: !hay }, async () => {
  const a = almacen(300);
  await a.increment('corta' + sufijo);
  await a.increment('corta' + sufijo);
  await new Promise((ok) => setTimeout(ok, 400));
  assert.equal((await a.increment('corta' + sufijo)).totalHits, 1);
});
