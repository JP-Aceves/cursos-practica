// Un worker con trabajos de 20 s, para ver qué hace «docker compose stop» con un trabajo a medias.
import { Worker } from 'bullmq';
import { Redis } from 'ioredis';
import { REDIS_DATOS_URL } from '../src/redis.ts';

const pausa = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));
const log = (msg: string, extra: object = {}) =>
  console.log(JSON.stringify({ t: new Date().toISOString().slice(11, 23), msg, ...extra }));

const conexion = new Redis(REDIS_DATOS_URL!, { maxRetriesPerRequest: null });
const worker = new Worker('lento', async (job) => {
  log('trabajo empieza', { id: job.id });
  await pausa(20_000);
  log('trabajo termina', { id: job.id });
}, { connection: conexion });

process.once('SIGTERM', async () => {
  log('apagando', { senal: 'SIGTERM' });
  await worker.close(); // espera al trabajo en curso
  conexion.disconnect();
  log('worker cerrado');
  process.exit(0);
});
log('worker listo');
