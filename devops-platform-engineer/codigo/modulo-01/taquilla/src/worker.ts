// El worker de correos: un proceso aparte, sin servidor HTTP. Se arranca con `node src/worker.ts`.
import { Queue, Worker } from 'bullmq';
import { Redis } from 'ioredis';
import { secreto } from './config.ts';
import { transporteDeRegistro } from './correo.ts';
import { transporteHttp } from './correo-http.ts';
import { NOMBRE_COLA, OPCIONES_POR_DEFECTO } from './colas.ts';
import { pool } from './db.ts';
import { REDIS_DATOS_URL } from './redis.ts';
import { enviarConfirmacion } from './trabajos/confirmacion.ts';
import { informeDiario } from './trabajos/informe.ts';

if (!REDIS_DATOS_URL) throw new Error('Falta REDIS_URL o REDIS_DATOS_URL');
// Con CORREO_URL el correo sale por HTTP; sin ella, solo se escribe una línea en el log
const transporte = process.env.CORREO_URL
  ? transporteHttp(process.env.CORREO_URL, secreto('CORREO_TOKEN') ?? '')
  : transporteDeRegistro;
const log = (msg: string, extra: object = {}) =>
  console.log(JSON.stringify({ t: new Date().toISOString().slice(11, 23), msg, ...extra }));

// En el worker, maxRetriesPerRequest queda en null: si Redis cae, espera y reintenta en vez de fallar
const conexion = new Redis(REDIS_DATOS_URL, { maxRetriesPerRequest: null });
conexion.on('error', (err) => console.error(JSON.stringify({ msg: 'worker_redis_error', err: String(err) })));

const worker = new Worker(NOMBRE_COLA, async (job) => {
  if (job.name === 'confirmacion') {
    const resultado = await enviarConfirmacion(job.id!, job.data, transporte);
    log('confirmacion', { job: job.id, resultado, intento: job.attemptsMade + 1 });
    return resultado;
  }
  if (job.name === 'informe') {
    const informe = await informeDiario();
    log('informe_diario', informe);
    return informe;
  }
  throw new Error(`trabajo desconocido: ${job.name}`);
}, { connection: conexion, concurrency: 5 });

worker.on('error', (err) => console.error(JSON.stringify({ msg: 'worker_error', err: String(err) })));
worker.on('failed', (job, err) =>
  log('trabajo_falla', { job: job?.id, intento: job?.attemptsMade, error: err.message }));

// La tarea programada se registra al arrancar: llamarla otra vez con el mismo id no la duplica
const cola = new Queue(NOMBRE_COLA, { connection: conexion, defaultJobOptions: OPCIONES_POR_DEFECTO });
await cola.upsertJobScheduler(
  'informe-diario',
  { pattern: '0 0 7 * * *', tz: 'Europe/Madrid' }, // cada día a las 7:00, hora de Madrid
  { name: 'informe', data: {}, opts: { attempts: 3 } },
);

// close() espera a los trabajos en curso y no tiene plazo propio: lo ponemos nosotros.
// BullMQ no cierra una conexión que se le pasa: se cierra a mano.
async function apagar(senal: string) {
  log('apagando', { senal });
  const plazo = setTimeout(() => process.exit(1), 25_000);
  await worker.close();
  await cola.close();
  conexion.disconnect();
  await pool.end();
  clearTimeout(plazo);
  log('worker_cerrado');
  process.exit(0);
}
process.once('SIGTERM', () => void apagar('SIGTERM'));
process.once('SIGINT', () => void apagar('SIGINT'));
log('worker_listo', { cola: NOMBRE_COLA });
