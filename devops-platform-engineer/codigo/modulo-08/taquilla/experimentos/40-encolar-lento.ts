// Pone un trabajo de 20 s en la cola «lento» y sale.
import { Queue } from 'bullmq';
import { Redis } from 'ioredis';
import { REDIS_DATOS_URL } from '../src/redis.ts';

const conexion = new Redis(REDIS_DATOS_URL!);
const cola = new Queue('lento', { connection: conexion });
await cola.obliterate({ force: true });
await cola.add('espera', {}, { jobId: 'lento-1' });
console.log(JSON.stringify({ msg: 'trabajo encolado' }));
await cola.close();
conexion.disconnect();
