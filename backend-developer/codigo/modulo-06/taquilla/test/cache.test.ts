// Necesita PostgreSQL (DATABASE_URL) y Redis (REDIS_URL).
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { pool } from '../src/db.ts';
import { cerrarRedis, conectarRedis, redisCache } from '../src/redis.ts';
import { arrancar, Cliente, usuarioNuevo } from '../soporte/ayuda.ts';

const hay = Boolean(process.env.DATABASE_URL && process.env.REDIS_URL);
let api: Awaited<ReturnType<typeof arrancar>>;

before(async () => {
  if (!hay) return;
  await conectarRedis();
  // Solo las claves del listado: otros tests comparten este Redis y sus contadores
  const claves = await redisCache!.keys('eventos:*');
  if (claves.length) await redisCache!.del(claves);
  api = await arrancar();
});
after(async () => {
  if (hay) await api.cerrar();
  await cerrarRedis();
  await pool.end();
});

const evento = (nombre: string) => ({
  nombre, lugar: 'Sala', ciudad: 'Cádiz', fecha: '2027-05-01T20:00:00Z', aforo: 20, precioCentimos: 1500,
});

test('el listado se sirve de la caché y un evento nuevo la invalida', { skip: !hay }, async () => {
  const admin = new Cliente(api.url);
  const u = await usuarioNuevo('admin');
  await admin.entrar(u.email, u.clave);

  const anon = new Cliente(api.url);
  const ruta = '/eventos?ciudad=C%C3%A1diz&limit=50';
  const primera = await anon.pedir('GET', ruta);
  const segunda = await anon.pedir('GET', ruta);
  assert.deepEqual([primera.cabeceras.get('x-cache'), segunda.cabeceras.get('x-cache')], ['MISS', 'HIT']);
  assert.deepEqual(segunda.cuerpo, primera.cuerpo);

  const creado = await admin.pedir('POST', '/eventos', evento('Nuevo en Cádiz'));
  assert.equal(creado.status, 201);
  const tercera = await anon.pedir('GET', ruta);
  assert.equal(tercera.cabeceras.get('x-cache'), 'MISS');
  assert.ok(tercera.cuerpo.items.some((e: { id: number }) => e.id === creado.cuerpo.id));
  await admin.pedir('DELETE', `/eventos/${creado.cuerpo.id}`);
});

test('dos consultas distintas no comparten copia, y la copia caduca sola', { skip: !hay }, async () => {
  const anon = new Cliente(api.url);
  const a = await anon.pedir('GET', '/eventos?limit=2');
  const b = await anon.pedir('GET', '/eventos?limit=3');
  assert.deepEqual([a.cabeceras.get('x-cache'), b.cabeceras.get('x-cache')], ['MISS', 'MISS']);
  const claves = await redisCache!.keys('eventos:lista:*');
  assert.ok(claves.length >= 2);
  for (const k of claves) assert.ok((await redisCache!.ttl(k)) <= 30 && (await redisCache!.ttl(k)) > 0);
});
