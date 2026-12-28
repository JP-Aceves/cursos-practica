// Token bucket por cliente. Con CUBO_ALMACEN=redis el cubo vive en Redis y lo comparten todas las réplicas;
// con memoria, cada proceso tiene el suyo (el límite real se multiplica por el número de réplicas).
import type { RequestHandler } from 'express';
import { problemas } from './errores.ts';
import { redisCache } from './redis.ts';

export type Modo = 'apagado' | 'registrar' | 'aplicar';
export type Resultado = { permitido: boolean; fichas: number; esperaMs: number };

// Redis ejecuta el script entero sin que nada se cuele en medio: leer, recargar, gastar y escribir son una operación.
const GASTAR_FICHA = `
local t = redis.call('TIME')
local ahora = t[1] * 1000 + math.floor(t[2] / 1000)
local capacidad = tonumber(ARGV[1])
local recarga = tonumber(ARGV[2])
local v = redis.call('HMGET', KEYS[1], 'fichas', 'ms')
local fichas = tonumber(v[1]) or capacidad
local antes = tonumber(v[2]) or ahora
local sube = (ahora - antes) / 1000 * recarga
fichas = math.min(capacidad, fichas + sube)
local permitido = 0
if fichas >= 1 then fichas = fichas - 1; permitido = 1 end
redis.call('HSET', KEYS[1], 'fichas', fichas, 'ms', ahora)
redis.call('PEXPIRE', KEYS[1], math.ceil(capacidad / recarga * 2000))
local espera = math.ceil((1 - fichas) / recarga * 1000)
return {permitido, math.floor(fichas * 1000), espera}`;

type Cubo = { fichas: number; ms: number };
const enMemoria = new Map<string, Cubo>();

export function gastarEnMemoria(clave: string, capacidad: number, recarga: number, ahora = Date.now()): Resultado {
  const c = enMemoria.get(clave) ?? { fichas: capacidad, ms: ahora };
  c.fichas = Math.min(capacidad, c.fichas + ((ahora - c.ms) / 1000) * recarga);
  c.ms = ahora;
  const permitido = c.fichas >= 1;
  if (permitido) c.fichas -= 1;
  enMemoria.set(clave, c);
  return { permitido, fichas: c.fichas, esperaMs: Math.ceil(((1 - c.fichas) / recarga) * 1000) };
}

async function gastarEnRedis(clave: string, capacidad: number, recarga: number): Promise<Resultado> {
  const [p, milesimas, esperaMs] = (await redisCache!.eval(GASTAR_FICHA, {
    keys: [`cubo:${clave}`],
    arguments: [String(capacidad), String(recarga)],
  })) as [number, number, number];
  return { permitido: p === 1, fichas: milesimas / 1000, esperaMs };
}

export type OpcionesCubo = { modo?: Modo; almacen?: 'redis' | 'memoria'; capacidad?: number; recarga?: number };

export function limitadorDeCubo({
  modo = (process.env.CUBO_MODO as Modo | undefined) ?? 'apagado',
  almacen = process.env.CUBO_ALMACEN === 'memoria' ? 'memoria' : 'redis',
  capacidad = Number(process.env.CUBO_CAPACIDAD ?? 20),
  recarga = Number(process.env.CUBO_RECARGA ?? 5),
}: OpcionesCubo = {}): RequestHandler {
  return async (req, res, next) => {
    if (modo === 'apagado') return next();
    const clave = req.ip ?? 'anonimo';
    let r: Resultado;
    try {
      r = almacen === 'redis' && redisCache ? await gastarEnRedis(clave, capacidad, recarga) : gastarEnMemoria(clave, capacidad, recarga);
    } catch (err) {
      // Falla abierto: sin Redis no se frena a nadie, pero queda dicho
      req.log.error({ msg: 'cubo_sin_redis', err: String(err) });
      return next();
    }
    if (r.permitido) return next();
    if (modo === 'registrar') {
      req.log.warn({ msg: 'cubo_habria_dado_429', clave });
      return next();
    }
    res.set('Retry-After', String(Math.ceil(r.esperaMs / 1000)));
    next(problemas.demasiadasPeticiones());
  };
}
