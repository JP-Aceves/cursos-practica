import { randomUUID } from 'node:crypto';
import { Queue, Worker } from 'bullmq';
import { Redis } from 'ioredis';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { comprarEntradas } from '../src/compra.ts';
import { pool } from '../src/db.ts';
import { REDIS_DATOS_URL } from '../src/redis.ts';
import { enviarConfirmacion } from '../src/trabajos/confirmacion.ts';
import { sembrarEvento, usuarioNuevo } from '../soporte/ayuda.ts';

let compraId: string;
let correo: string;

beforeEach(async () => {
  const u = await usuarioNuevo();
  const e = await sembrarEvento({ nombre: 'Con correo', aforo: 10, precioCentimos: 2500 });
  const { compra } = await comprarEntradas({ eventoId: e.id, cantidad: 2, email: u.email }, randomUUID(), u);
  compraId = compra.id;
  correo = u.email;
});

const filasDe = async (clave: string) =>
  (await pool.query('SELECT count(*)::int AS n FROM correos_enviados WHERE clave = $1', [clave])).rows[0].n;

describe('enviarConfirmacion', () => {
  it('el mismo trabajo dos veces envía un solo correo', async () => {
    const transporte = vi.fn(async () => {}); // un espía: registra cómo lo llamaron
    const jobId = `confirmacion-${compraId}`;
    expect(await enviarConfirmacion(jobId, { compraId }, transporte)).toBe('enviado');
    expect(await enviarConfirmacion(jobId, { compraId }, transporte)).toBe('repetido');
    expect(transporte).toHaveBeenCalledTimes(1);
    expect(transporte).toHaveBeenCalledWith(expect.objectContaining({ para: correo }));
    expect(await filasDe(jobId)).toBe(1);
  });

  it('si el transporte falla no queda fila y el reintento sí envía', async () => {
    const jobId = `confirmacion-${compraId}`;
    const roto = vi.fn().mockRejectedValue(new Error('sin servidor'));
    await expect(enviarConfirmacion(jobId, { compraId }, roto)).rejects.toThrow('sin servidor');
    expect(await filasDe(jobId)).toBe(0);
    expect(await enviarConfirmacion(jobId, { compraId }, async () => {})).toBe('enviado');
  });
});

// Estos dos pasan por BullMQ de verdad: un Worker y una cola con nombre propio, para no mezclarse con otros ficheros
async function colaDePrueba() {
  const nombre = `prueba-${randomUUID()}`;
  const conexion = new Redis(REDIS_DATOS_URL!, { maxRetriesPerRequest: null });
  const cola = new Queue(nombre, { connection: conexion });
  const cerrar = async (worker: Worker) => {
    await worker.close();
    await cola.obliterate({ force: true });
    await cola.close();
    conexion.disconnect(); // BullMQ no cierra una conexión que se le pasa
  };
  return { nombre, conexion, cola, cerrar };
}

describe('por la cola de verdad', () => {
  it('una compra que no existe es un error permanente: un solo intento', async () => {
    const { nombre, conexion, cola, cerrar } = await colaDePrueba();
    const intentos = vi.fn();
    const worker = new Worker(nombre, async (job) => {
      intentos();
      return enviarConfirmacion(job.id!, job.data, async () => {});
    }, { connection: conexion });
    await cola.add('confirmacion', { compraId: randomUUID() }, { attempts: 5, backoff: { type: 'fixed', delay: 50 } });
    // Se espera a la condición, no un tiempo fijo
    await vi.waitFor(async () => expect(await cola.getFailed()).toHaveLength(1));
    expect(intentos).toHaveBeenCalledTimes(1);
    await cerrar(worker);
  });

  it('dos trabajos con el mismo id, un correo', async () => {
    const { nombre, conexion, cola, cerrar } = await colaDePrueba();
    const transporte = vi.fn(async () => {});
    const procesados = vi.fn();
    const jobId = `confirmacion-${compraId}-cola`;
    const worker = new Worker(nombre, async (job) => {
      // el id de la fila es el del trabajo; aquí es el mismo en las dos pasadas
      await enviarConfirmacion(jobId, job.data, transporte);
      procesados();
    }, { connection: conexion });
    // removeOnComplete borra el trabajo terminado: el jobId ya no lo frena y llega un segundo trabajo
    await cola.add('confirmacion', { compraId }, { jobId: 'a', removeOnComplete: true });
    await vi.waitFor(() => expect(procesados).toHaveBeenCalledTimes(1));
    await cola.add('confirmacion', { compraId }, { jobId: 'b', removeOnComplete: true });
    await vi.waitFor(() => expect(procesados).toHaveBeenCalledTimes(2));
    expect(transporte).toHaveBeenCalledTimes(1);
    await cerrar(worker);
  });
});
