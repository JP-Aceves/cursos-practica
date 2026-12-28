import { UnrecoverableError } from 'bullmq';
import { Queue, Worker, conexion } from './cola.ts';

const DELAY = 200;
const marcas = new Map<string, number[]>();

// Falla hasta el intento 4; el trabajo «4xx» falla siempre con un error permanente
const worker = new Worker('reintentos', async (job) => {
  const lista = marcas.get(job.name) ?? [];
  lista.push(Date.now());
  marcas.set(job.name, lista);
  if (job.name === 'respuesta-4xx') throw new UnrecoverableError('la API contestó 404');
  if (job.attemptsMade < 3) throw new Error(`fallo del intento ${job.attemptsMade + 1}`);
  return 'ok';
}, { connection: conexion });
worker.on('error', (err) => console.error({ msg: 'worker_error', err: String(err) }));

const cola = new Queue('reintentos', { connection: conexion });
await cola.obliterate({ force: true });

const casos = [
  ['fixed', { type: 'fixed', delay: DELAY }],
  ['exponential', { type: 'exponential', delay: DELAY }],
  ['exponential-jitter', { type: 'exponential', delay: DELAY, jitter: 0.5 }],
  ['respuesta-4xx', { type: 'exponential', delay: DELAY }],
] as const;
for (const [nombre, backoff] of casos) {
  await cola.add(nombre, {}, { attempts: 5, backoff, removeOnComplete: true });
}

await new Promise<void>((ok) => {
  const t = setInterval(async () => {
    const { active, waiting, delayed } = await cola.getJobCounts('active', 'waiting', 'delayed');
    if (active + waiting + delayed === 0) { clearInterval(t); ok(); }
  }, 200);
});

for (const [nombre, lista] of marcas) {
  const esperas = lista.slice(1).map((t, i) => t - lista[i]!);
  console.log({ trabajo: nombre, intentos: lista.length, esperasMs: esperas });
}
console.log('fallidos', (await cola.getFailed()).map((j) => ({ name: j.name, motivo: j.failedReason, intentos: j.attemptsMade })));
await worker.close();
await cola.obliterate({ force: true });
await cola.close();
