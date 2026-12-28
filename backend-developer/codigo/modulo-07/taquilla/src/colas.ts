// El lado de la API: encolar. El worker (worker.ts) es otro proceso.
import { Queue } from 'bullmq';
import { Redis } from 'ioredis';
import { REDIS_DATOS_URL } from './redis.ts';

export const NOMBRE_COLA = 'correos';

// Opciones de los trabajos de la cola: cinco intentos con espera exponencial y azar
export const OPCIONES_POR_DEFECTO = {
  attempts: 5,
  backoff: { type: 'exponential', delay: 1_000, jitter: 0.5 },
  removeOnComplete: { count: 1_000 }, // por defecto se guardan para siempre
  removeOnFail: { count: 5_000 },
} as const;

let cola: Queue | undefined;
let conexionDeLaCola: Redis | undefined;

// La cola se crea en el primer uso: arrancar la API no abre ninguna conexión que no haga falta
function obtenerCola(): Queue | undefined {
  if (!REDIS_DATOS_URL) return undefined;
  if (!cola) {
    // En la cola, fallar rápido si Redis no responde: la API no se queda esperando
    const conexion = new Redis(REDIS_DATOS_URL, { enableOfflineQueue: false });
    conexionDeLaCola = conexion;
    conexion.on('error', (err) => console.error(JSON.stringify({ msg: 'cola_redis_error', err: String(err) })));
    cola = new Queue(NOMBRE_COLA, { connection: conexion, defaultJobOptions: OPCIONES_POR_DEFECTO });
    cola.on('error', (err) => console.error(JSON.stringify({ msg: 'cola_error', err: String(err) })));
  }
  return cola;
}

// El mismo jobId para la misma compra: mientras el trabajo exista, no se duplica.
// Los datos de un trabajo van en claro en Redis: solo el id de la compra, nunca el correo ni el total.
export async function encolarConfirmacion(compraId: string): Promise<void> {
  await obtenerCola()?.add('confirmacion', { compraId }, { jobId: `confirmacion-${compraId}` });
}

export async function cerrarCola(): Promise<void> {
  await cola?.close();
  conexionDeLaCola?.disconnect(); // BullMQ no cierra una conexión que le pasa quien la creó
  cola = undefined;
}
