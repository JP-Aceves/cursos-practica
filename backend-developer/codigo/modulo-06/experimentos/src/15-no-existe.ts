import { redis } from './redis.ts';

let consultas = 0;
const buscarEnLaBase = async (id: number) => (consultas++, id <= 10 ? { id } : null);

// Marca corta para «esta clave no existe»: un valor que ningún evento puede tener
const NO_EXISTE = '-';

async function leer(id: number, cachearAusentes: boolean) {
  const guardado = await redis.get(`evento:${id}`);
  if (guardado === NO_EXISTE) return null;
  if (guardado) return JSON.parse(guardado);
  const evento = await buscarEnLaBase(id);
  if (evento) await redis.set(`evento:${id}`, JSON.stringify(evento), { EX: 300 });
  else if (cachearAusentes) await redis.set(`evento:${id}`, NO_EXISTE, { EX: 30 });
  return evento;
}

for (const cachearAusentes of [false, true]) {
  await redis.flushDb();
  consultas = 0;
  // 1000 peticiones a ids que no existen, de 50 ids distintos
  for (let i = 0; i < 1000; i++) await leer(1000 + (i % 50), cachearAusentes);
  console.log({ cachearAusentes, peticiones: 1000, consultasALaBase: consultas });
}
await redis.flushDb();
await redis.close();
