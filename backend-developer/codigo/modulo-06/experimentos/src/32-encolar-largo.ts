import { Queue, conexion } from './cola.ts';

const cola = new Queue('largo', { connection: conexion });
await cola.add('largo', {}, { removeOnComplete: true });
await cola.close();
console.log('encolado');
