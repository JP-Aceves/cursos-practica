import { argon2, argon2Sync, randomBytes } from 'node:crypto';
import { promisify } from 'node:util';

const argon2Async = promisify(argon2);
const parametros = () => ({ message: 'una contraseña', nonce: randomBytes(16), tagLength: 32, memory: 19456, passes: 2, parallelism: 1 });

// Un latido cada 10 ms: el hueco más grande entre dos latidos es lo que el bucle estuvo bloqueado.
async function conLatido(trabajo: () => Promise<void>) {
  let ultimo = performance.now();
  let hueco = 0;
  const latido = setInterval(() => {
    const ahora = performance.now();
    hueco = Math.max(hueco, ahora - ultimo);
    ultimo = ahora;
  }, 10);
  const t0 = performance.now();
  await trabajo();
  await new Promise((ok) => setTimeout(ok, 30)); // un latido más tras el trabajo
  clearInterval(latido);
  return { totalMs: Math.round(performance.now() - t0), huecoMs: Math.round(hueco) };
}

const sync = await conLatido(async () => {
  for (let i = 0; i < 8; i++) argon2Sync('argon2id', parametros());
});
const asinc = await conLatido(async () => {
  await Promise.all(Array.from({ length: 8 }, () => argon2Async('argon2id', parametros())));
});
console.log('argon2Sync , 8 hashes seguidos :', sync);
console.log('argon2 asíncrono, 8 a la vez    :', asinc);
