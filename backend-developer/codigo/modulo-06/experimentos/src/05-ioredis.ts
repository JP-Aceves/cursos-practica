import { Redis } from 'ioredis';

// ioredis conecta al crear el cliente; no hay connect()
const cliente = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379');
cliente.on('error', (err) => console.error({ msg: 'redis_error', err: String(err) }));

await cliente.set('saludo', 'hola', 'EX', 60);
console.log(await cliente.get('saludo'));
await cliente.hset('evento:3', { nombre: 'Folk', aforo: 25 });
console.log(await cliente.hgetall('evento:3'));
await cliente.quit();
