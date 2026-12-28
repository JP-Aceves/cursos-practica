import { redis } from './redis.ts';
import { pausa } from './pausa.ts';

// La «base de datos» del ejemplo: tarda 50 ms y cuenta cuántas veces se la consulta
let consultas = 0;
async function leerDeLaBase(id: number) {
  consultas++;
  await pausa(50);
  return { id, nombre: `Evento ${id}` };
}

async function leerEvento(id: number) {
  const guardado = await redis.get(`evento:${id}`);
  if (guardado) return { origen: 'redis', evento: JSON.parse(guardado) };

  const evento = await leerDeLaBase(id);
  await redis.set(`evento:${id}`, JSON.stringify(evento), { EX: 300 });
  return { origen: 'base', evento };
}

await redis.flushDb();
await redis.sendCommand(['CONFIG', 'RESETSTAT']);
for (let i = 0; i < 5; i++) {
  const t0 = performance.now();
  const { origen } = await leerEvento(1);
  console.log({ lectura: i + 1, origen, ms: Math.round(performance.now() - t0) });
}
const info = await redis.info('stats');
console.log({
  consultasALaBase: consultas,
  keyspace_hits: info.match(/keyspace_hits:(\d+)/)?.[1],
  keyspace_misses: info.match(/keyspace_misses:(\d+)/)?.[1],
});
await redis.close();
