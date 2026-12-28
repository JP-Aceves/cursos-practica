// Necesita PostgreSQL (DATABASE_URL) y Redis para las colas (REDIS_DATOS_URL o REDIS_URL).
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { Queue, Worker } from 'bullmq';
import { Redis } from 'ioredis';
import { comprarEntradas } from '../src/compra.ts';
import { crearEvento } from '../src/almacen.ts';
import { pool } from '../src/db.ts';
import type { Correo } from '../src/correo.ts';
import { REDIS_DATOS_URL } from '../src/redis.ts';
import { enviarConfirmacion } from '../src/trabajos/confirmacion.ts';
import { usuarioNuevo } from '../soporte/ayuda.ts';

const hay = Boolean(process.env.DATABASE_URL && REDIS_DATOS_URL);
let compraId = '';
let correo = '';

before(async () => {
  if (!hay) return;
  const u = await usuarioNuevo();
  const e = await crearEvento({
    nombre: 'Con correo', lugar: 'Sala', ciudad: 'Sevilla', fecha: '2027-06-01T20:00:00Z',
    aforo: 10, precioCentimos: 2500, estado: 'publicado', detalles: {},
  });
  const { compra } = await comprarEntradas({ eventoId: e.id, cantidad: 2, email: u.email }, randomUUID(), u);
  compraId = compra.id;
  correo = u.email;
});
after(async () => { await pool.end(); });

test('el mismo trabajo dos veces envía un solo correo', { skip: !hay }, async () => {
  const enviados: Correo[] = [];
  const transporte = async (c: Correo) => { enviados.push(c); };
  const jobId = `confirmacion-${compraId}`;
  assert.equal(await enviarConfirmacion(jobId, { compraId }, transporte), 'enviado');
  assert.equal(await enviarConfirmacion(jobId, { compraId }, transporte), 'repetido');
  assert.equal(enviados.length, 1);
  assert.equal(enviados[0]!.para, correo);
  const { rows } = await pool.query('SELECT count(*)::int AS n FROM correos_enviados WHERE clave = $1', [jobId]);
  assert.equal(rows[0].n, 1);
});

test('si el transporte falla no queda fila y el reintento sí envía', { skip: !hay }, async () => {
  const u = await usuarioNuevo();
  const e = await crearEvento({
    nombre: 'Falla', lugar: 'Sala', ciudad: 'Sevilla', fecha: '2027-06-02T20:00:00Z',
    aforo: 10, precioCentimos: 1000, estado: 'publicado', detalles: {},
  });
  const { compra } = await comprarEntradas({ eventoId: e.id, cantidad: 1 }, randomUUID(), u);
  const jobId = `confirmacion-${compra.id}`;
  await assert.rejects(enviarConfirmacion(jobId, { compraId: compra.id }, async () => { throw new Error('sin servidor'); }), /sin servidor/);
  const { rows } = await pool.query('SELECT 1 FROM correos_enviados WHERE clave = $1', [jobId]);
  assert.equal(rows.length, 0);
  assert.equal(await enviarConfirmacion(jobId, { compraId: compra.id }, async () => {}), 'enviado');
});

test('una compra que no existe es un error permanente: un solo intento', { skip: !hay }, async () => {
  let intentos = 0;
  const nombre = `prueba-${randomUUID()}`;
  const conexion = new Redis(REDIS_DATOS_URL!, { maxRetriesPerRequest: null });
  const cola = new Queue(nombre, { connection: conexion });
  const worker = new Worker(nombre, async (job) => {
    intentos++;
    return enviarConfirmacion(job.id!, job.data, async () => {});
  }, { connection: conexion });
  await cola.add('confirmacion', { compraId: randomUUID() }, { attempts: 5, backoff: { type: 'fixed', delay: 50 } });
  await new Promise((ok) => setTimeout(ok, 800));
  assert.equal(intentos, 1);
  assert.equal((await cola.getFailed()).length, 1);
  await worker.close();
  await cola.obliterate({ force: true });
  await cola.close();
  conexion.disconnect();
});

test('por la cola de verdad: dos trabajos con el mismo id, un correo', { skip: !hay }, async () => {
  const enviados: Correo[] = [];
  const nombre = `prueba-${randomUUID()}`;
  const conexion = new Redis(REDIS_DATOS_URL!, { maxRetriesPerRequest: null });
  const cola = new Queue(nombre, { connection: conexion });
  const jobId = `confirmacion-${compraId}-cola`;
  const worker = new Worker(nombre, (job) =>
    // el id de la fila es el del trabajo; aquí es el mismo en las dos pasadas
    enviarConfirmacion(jobId, job.data, async (c) => { enviados.push(c); }), { connection: conexion });
  // removeOnComplete borra el trabajo terminado: el jobId ya no lo frena y llega un segundo trabajo
  await cola.add('confirmacion', { compraId }, { jobId: 'a', removeOnComplete: true });
  await new Promise((ok) => setTimeout(ok, 500));
  await cola.add('confirmacion', { compraId }, { jobId: 'b', removeOnComplete: true });
  await new Promise((ok) => setTimeout(ok, 500));
  assert.equal(enviados.length, 1);
  await worker.close();
  await cola.obliterate({ force: true });
  await cola.close();
  conexion.disconnect();
});
