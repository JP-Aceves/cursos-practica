import { Queue, conexion } from './cola.ts';

const cola = new Queue('informes', { connection: conexion });
await cola.obliterate({ force: true });

const plantilla = { name: 'informe', data: {}, opts: { attempts: 3 } };
for (let i = 0; i < 3; i++) {
  await cola.upsertJobScheduler('informe-diario', { pattern: '0 0 7 * * *', tz: 'Europe/Madrid' }, plantilla);
}
const schedulers = await cola.getJobSchedulers();
console.log('schedulers tras tres upsert:', schedulers.length);
console.log(schedulers.map((s) => ({ key: s.key, pattern: s.pattern, tz: s.tz, next: s.next && new Date(s.next).toISOString() })));
console.log('trabajos retrasados:', (await cola.getDelayed()).map((j) => ({ name: j.name, delay: j.delay > 0 })));

await cola.removeJobScheduler('informe-diario');
console.log('tras quitarlo:', (await cola.getJobSchedulers()).length);
await cola.obliterate({ force: true });
await cola.close();
