import { Worker, conexion } from './cola.ts';

const pausa = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));
const log = (msg: string, extra: object = {}) => console.log(JSON.stringify({ t: new Date().toISOString().slice(11, 23), msg, ...extra }));

const worker = new Worker('largo', async (job) => {
  log('trabajo empieza', { id: job.id, intentosIniciados: job.attemptsStarted, vecesEstancado: job.stalledCounter });
  await pausa(20_000); // un trabajo de 20 s
  log('trabajo termina', { id: job.id });
}, { connection: conexion });
worker.on('error', (err) => log('worker_error', { err: String(err) }));
worker.on('failed', (job, err) => log('trabajo falla', { id: job?.id, err: String(err) }));

async function apagar(senal: string) {
  log('apagando', { senal });
  const plazo = setTimeout(() => process.exit(1), 25_000); // close() no tiene plazo propio
  await worker.close(); // deja de coger trabajos y espera a los que tiene
  clearTimeout(plazo);
  log('worker cerrado');
  process.exit(0);
}
process.on('SIGTERM', () => void apagar('SIGTERM'));
process.on('SIGINT', () => void apagar('SIGINT'));
log('worker listo');
