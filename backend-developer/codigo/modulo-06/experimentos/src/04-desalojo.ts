import { redis } from './redis.ts';

const politica = process.argv[2] ?? 'allkeys-lru';
await redis.flushDb();
await redis.configSet('maxmemory', '10mb');
await redis.configSet('maxmemory-policy', politica);
await redis.sendCommand(['CONFIG', 'RESETSTAT']);

const valor = 'x'.repeat(1024); // 1 KB por clave
let escritas = 0;
let primerError = '';
for (let i = 0; i < 20_000; i++) {
  try {
    await redis.set(`k:${i}`, valor);
    escritas++;
  } catch (err) {
    primerError ||= String(err);
  }
}

// ¿Cuántas de las primeras 1000 claves siguen ahí?
let vivas = 0;
for (let i = 0; i < 1000; i++) if ((await redis.get(`k:${i}`)) !== null) vivas++;

const info = await redis.info('stats');
const dato = (nombre: string) => info.match(new RegExp(`${nombre}:(\\d+)`))?.[1];
console.log({
  politica,
  intentos: 20_000,
  escritas,
  claves: await redis.dbSize(),
  evicted_keys: dato('evicted_keys'),
  primerasMilVivas: vivas,
  primerError,
});

await redis.configSet('maxmemory', '0');
await redis.configSet('maxmemory-policy', 'noeviction');
await redis.flushDb();
await redis.close();
