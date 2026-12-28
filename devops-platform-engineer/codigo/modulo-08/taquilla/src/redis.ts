// Dos servidores con trabajos distintos (README, «Dos Redis»):
//  - redisCache: caché y contadores del límite. Se puede perder: allkeys-lru.
//  - redisDatos: sesiones y colas. No se puede perder: noeviction y AOF.
// Sin REDIS_URL, Taquilla funciona como en el módulo 05 (sesión en PostgreSQL, contadores en memoria).
import { createClient } from 'redis';
import { secreto } from './config.ts';

function crear(url: string, nombre: string) {
  const cliente = createClient({
    url,
    // Sin conexión, los comandos fallan al momento en vez de esperar en una cola
    disableOfflineQueue: true,
    socket: { connectTimeout: 2_000 },
  });
  // Sin este oyente, un fallo de conexión tumba el proceso
  cliente.on('error', (err) => {
    console.error(JSON.stringify({ msg: 'redis_error', servidor: nombre, err: String(err) }));
  });
  return cliente;
}

export type ClienteRedis = ReturnType<typeof crear>;

export const REDIS_URL = secreto('REDIS_URL');
export const REDIS_DATOS_URL = secreto('REDIS_DATOS_URL') ?? REDIS_URL;

export const redisCache = REDIS_URL ? crear(REDIS_URL, 'cache') : undefined;
export const redisDatos =
  REDIS_DATOS_URL === REDIS_URL ? redisCache : REDIS_DATOS_URL ? crear(REDIS_DATOS_URL, 'datos') : undefined;

// Abre las conexiones. Sin esperar a que Redis responda, la API arranca igual:
// la caché se salta sola y el límite sigue la política que le toque.
export async function conectarRedis(): Promise<void> {
  for (const c of new Set([redisCache, redisDatos])) {
    if (c && !c.isOpen) await c.connect();
  }
}

export async function cerrarRedis(): Promise<void> {
  for (const c of new Set([redisCache, redisDatos])) {
    if (c?.isOpen) await c.close();
  }
}
