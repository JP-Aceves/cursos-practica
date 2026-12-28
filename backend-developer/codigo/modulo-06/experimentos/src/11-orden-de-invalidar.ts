import { redis } from './redis.ts';
import { pausa } from './pausa.ts';

// La base guarda un precio. Escribir en ella tarda 100 ms; leer, 0.
let precioEnBase = 100;
const escribirEnBase = async (precio: number) => {
  await pausa(100);
  precioEnBase = precio;
};

// Cache-aside con una pausa entre leer la base y guardar la copia
async function leer(pausaAntesDeGuardar = 0) {
  const guardado = await redis.get('precio');
  if (guardado) return guardado;
  const valor = String(precioEnBase);
  await pausa(pausaAntesDeGuardar);
  await redis.set('precio', valor, { EX: 300 });
  return valor;
}

async function prueba(nombre: string, escribir: () => Promise<void>, pausaLector: number, tLector: number) {
  precioEnBase = 100;
  await redis.flushDb();
  const escritor = escribir();
  await pausa(tLector);
  const durante = await leer(pausaLector); // un lector que llega con la caché vacía, mientras se escribe
  await escritor;
  await pausa(300);
  console.log({ nombre, lectorVio: durante, cacheDespues: await redis.get('precio'), base: precioEnBase });
}

// Mal: borrar la copia y después escribir en la base
await prueba('borrar y luego UPDATE', async () => {
  await redis.del('precio');
  await escribirEnBase(150);
}, 0, 20);

// Bien: escribir en la base y después borrar la copia
await prueba('UPDATE y luego borrar', async () => {
  await escribirEnBase(150);
  await redis.del('precio');
}, 0, 20);

// El hueco que queda aun en el orden bueno: el lector leyó el 100 antes del UPDATE
// y tarda en guardarlo hasta después del borrado
await prueba('UPDATE y luego borrar, lector lento', async () => {
  await escribirEnBase(150);
  await redis.del('precio');
}, 200, 60);

await redis.flushDb();
await redis.close();
