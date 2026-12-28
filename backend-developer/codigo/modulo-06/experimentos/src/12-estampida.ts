import { randomUUID } from 'node:crypto';
import { redis } from './redis.ts';
import { pausa } from './pausa.ts';

let consultas = 0;
const leerDeLaBase = async () => {
  consultas++;
  await pausa(100);
  return JSON.stringify({ nombre: 'Evento 1' });
};

// Sin protección: cada petición que ve la caché vacía va a la base
async function ingenua() {
  const guardado = await redis.get('evento:1');
  if (guardado) return guardado;
  const valor = await leerDeLaBase();
  await redis.set('evento:1', valor, { EX: 300 });
  return valor;
}

// Con cerrojo: solo una petición recarga; las demás esperan y vuelven a mirar
const LIBERAR = `if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) end return 0`;
async function conCerrojo() {
  for (let intento = 0; intento < 50; intento++) {
    const guardado = await redis.get('evento:1');
    if (guardado) return guardado;
    const dueno = randomUUID();
    const mio = await redis.set('cerrojo:evento:1', dueno, { NX: true, EX: 10 });
    if (mio) {
      try {
        const valor = await leerDeLaBase();
        await redis.set('evento:1', valor, { EX: 300 });
        return valor;
      } finally {
        await redis.eval(LIBERAR, { keys: ['cerrojo:evento:1'], arguments: [dueno] });
      }
    }
    await pausa(20);
  }
  throw new Error('la recarga tardó demasiado');
}

for (const [nombre, leer] of [['sin cerrojo', ingenua], ['con cerrojo', conCerrojo]] as const) {
  await redis.flushDb();
  consultas = 0;
  await Promise.all(Array.from({ length: 200 }, () => leer()));
  console.log({ nombre, peticiones: 200, consultasALaBase: consultas });
}
await redis.flushDb();
await redis.close();
