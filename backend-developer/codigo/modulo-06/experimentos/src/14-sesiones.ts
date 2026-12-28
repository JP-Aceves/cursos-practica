import { redis } from './redis.ts';
import { almacenDeRedis } from './sesiones-redis.ts';
import { pausa } from './pausa.ts';

await redis.flushDb();
// Caducidades de juguete: inactividad de 2 s y absoluta de 5 s
const sesiones = almacenDeRedis(redis, { inactividadS: 2, absolutaS: 5 });
const ana = { id: 'u-ana', email: 'ana@example.com', rol: 'usuario' };

const token = await sesiones.crear(ana);
const id = token.split('.')[0]!;
const ttl = async () => Math.round((await redis.pTTL(`sesion:${id}`)) / 100) / 10; // segundos
console.log('crear      ', { ttl: await ttl() });

await pausa(1500);
console.log('uso a 1,5 s', (await sesiones.leer(token))?.email, { ttl: await ttl() });
await pausa(1500);
console.log('uso a 3,0 s', (await sesiones.leer(token))?.email, { ttl: await ttl() });
await pausa(1200);
console.log('uso a 4,2 s', (await sesiones.leer(token))?.email, { ttl: await ttl() }, '<- recortado a lo que queda de la absoluta');
await pausa(1300);
console.log('uso a 5,5 s', await sesiones.leer(token), '<- la absoluta ha caducado');

// Varias sesiones y cerrar las demás
const a = await sesiones.crear(ana);
const b = await sesiones.crear(ana);
const c = await sesiones.crear(ana);
console.log('sesiones de ana', await redis.sCard('sesiones:u-ana'));
await sesiones.cerrarLasDemas('u-ana', b.split('.')[0]!);
console.log('tras cerrar las demás', {
  a: Boolean(await sesiones.leer(a)), b: Boolean(await sesiones.leer(b)), c: Boolean(await sesiones.leer(c)),
});
await sesiones.cerrar(b.split('.')[0]!);
console.log('tras cerrar b', Boolean(await sesiones.leer(b)));
console.log('secreto equivocado', await sesiones.leer(`${id}.${'A'.repeat(43)}`));

await redis.flushDb();
await redis.close();
