import { argon2, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

// La versión asíncrona: argon2Sync pararía el bucle de eventos.
const argon2Async = promisify(argon2);
// Mínimo de OWASP: 19 MiB, 2 pasadas, un hilo. La memoria va en KiB.
export const COSTE = { memory: 19456, passes: 2, parallelism: 1 };

export async function hashPassword(plana: string, coste = COSTE) {
  const sal = randomBytes(16);
  const huella = await argon2Async('argon2id',
    { message: plana, nonce: sal, tagLength: 32, ...coste });
  const { memory, passes, parallelism } = coste;
  return ['argon2id', `${memory},${passes},${parallelism}`,
    sal.toString('base64url'), huella.toString('base64url')].join('$');
}

export async function verifyPassword(plana: string, guardada: string) {
  const [alg, coste, sal, huella] = guardada.split('$');
  if (alg !== 'argon2id' || !coste || !sal || !huella) return false;
  const [memory, passes, parallelism] = coste.split(',').map(Number);
  const esperada = Buffer.from(huella, 'base64url');
  const actual = await argon2Async('argon2id', {
    message: plana, nonce: Buffer.from(sal, 'base64url'),
    tagLength: esperada.length,
    memory: memory!, passes: passes!, parallelism: parallelism!,
  });
  return timingSafeEqual(actual, esperada);
}

// Si el coste guardado es menor que el actual, se rehace el hash en el siguiente login correcto.
export function necesitaRehash(guardada: string): boolean {
  const [memory, passes, parallelism] =
    (guardada.split('$')[1] ?? '').split(',').map(Number);
  return memory! < COSTE.memory || passes! < COSTE.passes
    || parallelism! < COSTE.parallelism;
}
