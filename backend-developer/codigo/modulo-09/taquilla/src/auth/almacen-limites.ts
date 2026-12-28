// Contadores de express-rate-limit en Redis, compartidos entre todas las instancias de la API.
// Todo lo que toca un contador va en un script Lua: Redis lo ejecuta de una vez, sin nada en medio.
import { createHash } from 'node:crypto';
import type { Options, Store } from 'express-rate-limit';
import type { ClienteRedis } from '../redis.ts';

// Cuenta y, si la clave es nueva o se quedó sin caducidad, la fija. Devuelve el contador y los ms que le quedan.
const INCREMENTAR = `
local n = redis.call('INCR', KEYS[1])
if n == 1 or redis.call('PTTL', KEYS[1]) < 0 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
end
return {n, redis.call('PTTL', KEYS[1])}`;

// Resta solo si la clave sigue ahí: un DECR sobre una clave caducada la crearía en -1 y sin caducidad
const DECREMENTAR = `
if redis.call('EXISTS', KEYS[1]) == 1 then return redis.call('DECR', KEYS[1]) end
return 0`;

// La clave de login lleva el correo: en Redis solo se guarda su huella, no el texto
const huella = (clave: string) => createHash('sha256').update(clave).digest('base64url').slice(0, 22);

export class AlmacenRedisDeLimites implements Store {
  localKeys = false; // los contadores se comparten entre instancias
  prefix: string;
  private ventanaMs = 60_000;
  private redis: ClienteRedis;

  constructor(redis: ClienteRedis, prefix: string) {
    this.redis = redis;
    this.prefix = `rl:${prefix}:`;
  }

  init(opciones: Options) {
    this.ventanaMs = opciones.windowMs;
  }

  async increment(clave: string) {
    const [totalHits, ms] = (await this.redis.eval(INCREMENTAR, {
      keys: [this.prefix + huella(clave)], arguments: [String(this.ventanaMs)],
    })) as [number, number];
    return { totalHits, resetTime: new Date(Date.now() + ms) };
  }

  async decrement(clave: string) {
    await this.redis.eval(DECREMENTAR, { keys: [this.prefix + huella(clave)] });
  }

  async resetKey(clave: string) {
    await this.redis.del(this.prefix + huella(clave));
  }
}
