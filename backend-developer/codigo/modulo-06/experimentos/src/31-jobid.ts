import { Queue, Worker, conexion } from './cola.ts';

const cola = new Queue('jobid', { connection: conexion });
await cola.obliterate({ force: true });
let ejecuciones = 0;
const worker = new Worker('jobid', async () => { ejecuciones++; }, { connection: conexion });
worker.on('error', (err) => console.error({ msg: 'worker_error', err: String(err) }));
const espera = () => new Promise((ok) => setTimeout(ok, 500));

// 1. Mismo jobId mientras el trabajo existe: Redis guarda uno solo (en la v6 un trabajo en una cola en pausa cuenta como waiting)
await cola.pause();
const a = await cola.add('envio', { compra: 7 }, { jobId: 'confirmacion-7' });
const b = await cola.add('envio', { compra: 7 }, { jobId: 'confirmacion-7' });
console.log('dos add con el mismo jobId ->', { mismoTrabajo: a.id === b.id, enCola: await cola.getJobCountByTypes('waiting') });
await cola.resume();
await espera();
console.log('tras ejecutarse', { ejecuciones });

// 2. El trabajo terminado sigue guardado (removeOnComplete no está puesto): el jobId aún lo frena
await cola.add('envio', { compra: 7 }, { jobId: 'confirmacion-7' });
await espera();
console.log('otro add con el trabajo terminado guardado', { ejecuciones });

// 3. Con removeOnComplete, el trabajo desaparece y el mismo jobId vale otra vez
await cola.obliterate({ force: true });
ejecuciones = 0;
await cola.add('envio', { compra: 8 }, { jobId: 'confirmacion-8', removeOnComplete: true });
await espera();
await cola.add('envio', { compra: 8 }, { jobId: 'confirmacion-8', removeOnComplete: true });
await espera();
console.log('con removeOnComplete', { ejecuciones });

await worker.close();
await cola.obliterate({ force: true });
await cola.close();
