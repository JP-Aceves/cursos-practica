// Cache-aside del listado de eventos. La caché nunca es obligatoria: si Redis falla, se lee de la base.
import { createHash } from 'node:crypto';
import { redisCache } from './redis.ts';

export type Origen = 'HIT' | 'MISS' | 'SIN-CACHE';

const enCurso = new Map<string, Promise<string>>(); // recargas en marcha en este proceso

function aviso(err: unknown) {
  console.error(JSON.stringify({ msg: 'cache_error', err: String(err) }));
}

// Lee la copia o la carga. Devuelve el JSON ya serializado: así se guarda y se envía sin volver a codificar.
export async function leerConCache(
  clave: string,
  ttlS: number,
  cargar: () => Promise<unknown>,
): Promise<{ json: string; origen: Origen }> {
  const redis = redisCache;
  if (!redis) return { json: JSON.stringify(await cargar()), origen: 'SIN-CACHE' };

  try {
    const guardado = await redis.get(clave);
    if (guardado !== null) {
      await redis.hIncrBy('cache:estadisticas', 'aciertos', 1);
      return { json: guardado, origen: 'HIT' };
    }
    await redis.hIncrBy('cache:estadisticas', 'fallos', 1);
  } catch (err) {
    aviso(err);
    return { json: JSON.stringify(await cargar()), origen: 'SIN-CACHE' };
  }

  // Si ya hay una recarga de esta clave en este proceso, se espera a esa en vez de lanzar otra
  let recarga = enCurso.get(clave);
  if (!recarga) {
    recarga = (async () => {
      const json = JSON.stringify(await cargar());
      try {
        await redis.set(clave, json, { EX: ttlS });
      } catch (err) {
        aviso(err);
      }
      return json;
    })().finally(() => enCurso.delete(clave));
    enCurso.set(clave, recarga);
  }
  return { json: await recarga, origen: 'MISS' };
}

// La clave lleva una versión: subirla invalida todas las páginas del listado de golpe
const VERSION = 'eventos:version';

export async function claveDeLista(consulta: Record<string, unknown>): Promise<string> {
  const ordenada = Object.entries(consulta).filter(([, v]) => v !== undefined).sort(([a], [b]) => a.localeCompare(b));
  const huella = createHash('sha256').update(JSON.stringify(ordenada)).digest('hex').slice(0, 16);
  let version = '0';
  try {
    version = (await redisCache?.get(VERSION)) ?? '0';
  } catch (err) {
    aviso(err);
  }
  return `eventos:lista:v${version}:${huella}`;
}

// Se llama después de escribir en la base, nunca antes
export async function invalidarLista(): Promise<void> {
  try {
    await redisCache?.incr(VERSION);
  } catch (err) {
    aviso(err);
  }
}
