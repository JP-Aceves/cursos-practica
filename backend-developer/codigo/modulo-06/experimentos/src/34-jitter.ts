import { Queue, Worker, conexion } from './cola.ts';

const DELAY = 400;
const cola = new Queue('jitter', { connection: conexion });
await cola.obliterate({ force: true });
const esperas = new Map<string, number[]>(); // por jitter
const ultimo = new Map<string, number>();

const worker = new Worker('jitter', async (job) => {
  const ahora = Date.now();
  if (job.attemptsMade === 1) esperas.get(job.name)!.push(ahora - ultimo.get(job.id!)!);
  ultimo.set(job.id!, ahora);
  if (job.attemptsMade < 1) throw new Error('primer intento falla');
}, { connection: conexion, concurrency: 50 });
worker.on('error', (err) => console.error({ msg: 'worker_error', err: String(err) }));

for (const jitter of [0, 0.5, 1]) {
  esperas.set(`jitter-${jitter}`, []);
  for (let i = 0; i < 30; i++) {
    await cola.add(`jitter-${jitter}`, {}, { attempts: 2, backoff: { type: 'fixed', delay: DELAY, jitter }, removeOnComplete: true });
  }
}
await new Promise((ok) => setTimeout(ok, 3000));
for (const [nombre, lista] of esperas) {
  console.log({ nombre, delay: DELAY, muestras: lista.length, minMs: Math.min(...lista), maxMs: Math.max(...lista) });
}
await worker.close();
await cola.obliterate({ force: true });
await cola.close();
