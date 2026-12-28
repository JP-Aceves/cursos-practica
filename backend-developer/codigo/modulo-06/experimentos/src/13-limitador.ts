import { redis } from './redis.ts';
import { pausa } from './pausa.ts';

const LIMITE = 100;
const VENTANA_S = 60;

// 1. INCR y EXPIRE: dos comandos
async function conIncrExpire(clave: string) {
  const n = await redis.incr(clave);
  if (n === 1) await redis.expire(clave, VENTANA_S);
  return n <= LIMITE;
}

// 2. INCREX: contar, poner tope y fijar la caducidad en un solo comando
async function conIncrex(clave: string) {
  const respuesta = await redis.sendCommand<[number, number]>([
    'INCREX', clave, 'BYINT', '1', 'UBOUND', String(LIMITE), 'EX', String(VENTANA_S), 'ENX',
  ]);
  return Number(respuesta[1]) === 1; // el incremento aplicado: 1 pasa, 0 se rechaza
}

// 3. Lua: lo mismo, con un script que Redis ejecuta de una vez
const SCRIPT = `
local n = redis.call('INCR', KEYS[1])
if n == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
return n`;
async function conLua(clave: string) {
  const n = Number(await redis.eval(SCRIPT, { keys: [clave], arguments: [String(VENTANA_S)] }));
  return n <= LIMITE;
}

for (const [nombre, limitar] of [['INCR + EXPIRE', conIncrExpire], ['INCREX', conIncrex], ['Lua', conLua]] as const) {
  await redis.flushDb();
  const resultados = await Promise.all(Array.from({ length: 200 }, () => limitar('rl:127.0.0.1')));
  console.log({
    nombre,
    peticiones: 200,
    pasan: resultados.filter(Boolean).length,
    ttl: await redis.ttl('rl:127.0.0.1'),
    valorDelContador: await redis.get('rl:127.0.0.1'),
  });
}

// El hueco de INCR + EXPIRE: el proceso cae entre los dos comandos
await redis.flushDb();
await redis.incr('rl:huerfana'); // y aquí «cae»: nunca llega el EXPIRE
console.log({ hueco: 'cae entre INCR y EXPIRE', ttl: await redis.ttl('rl:huerfana') });

// El defecto de la ventana fija: ráfagas a los dos lados del cambio de ventana
await redis.flushDb();
const ventana = async (clave: string) => {
  const n = await redis.incr(clave);
  if (n === 1) await redis.pExpire(clave, 2000); // ventana de 2 s para verlo
  return n <= LIMITE;
};
let pasan = 0;
if (await ventana('rl:rafaga')) pasan++; // abre la ventana
await pausa(1900);
const inicio = performance.now();
for (let i = 0; i < 99; i++) if (await ventana('rl:rafaga')) pasan++; // llenan lo que queda
await pausa(150); // la ventana caduca
for (let i = 0; i < 100; i++) if (await ventana('rl:rafaga')) pasan++; // ventana nueva
console.log({ ventanaDe: '2 s', limite: LIMITE, pasaron: pasan, enMs: Math.round(performance.now() - inicio) });

await redis.flushDb();
await redis.close();
