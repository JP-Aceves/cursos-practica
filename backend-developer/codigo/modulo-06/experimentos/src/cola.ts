import { Queue, Worker } from 'bullmq';
import type { ConnectionOptions } from 'bullmq';

// Las opciones de conexión de ioredis; el host sale del entorno
export const conexion: ConnectionOptions = {
  host: process.env.REDIS_HOST ?? 'localhost',
  port: Number(process.env.REDIS_PORT ?? 6379),
};
export { Queue, Worker };
