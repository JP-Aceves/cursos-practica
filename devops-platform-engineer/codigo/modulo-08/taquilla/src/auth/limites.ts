import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import type { Request, RequestHandler } from 'express';
import { problemas } from '../errores.ts';
import { redisCache } from '../redis.ts';
import { AlmacenRedisDeLimites } from './almacen-limites.ts';

type Opciones = { limit: number; windowMs: number };
const correoDe = (req: Request) =>
  String(req.body?.email ?? '').trim().toLowerCase();
const clave = (req: Request) =>
  `${ipKeyGenerator(req.ip ?? '')}|${correoDe(req)}`;
const alExceder: RequestHandler = (_req, _res, next) =>
  next(problemas.demasiadasPeticiones());

// Con Redis, los contadores se comparten entre instancias. Si Redis falla, el login no se abre sin límite:
// el error llega al manejador y la petición se rechaza.
const almacenDe = (nombre: string) => (redisCache ? { store: new AlmacenRedisDeLimites(redisCache, nombre) } : {});

const base = (o: Opciones) => ({
  ...o,
  skipSuccessfulRequests: true, // solo cuentan los fallos
  standardHeaders: 'draft-8' as const,
  legacyHeaders: false,
  handler: alExceder,
});

// Tres límites: el mismo correo desde la misma IP, todos los fallos de una IP y, nuevo en el módulo 06,
// todos los fallos de un correo desde cualquier IP (un ataque repartido entre muchas IP).
export function limitesDeLogin(
  porCuenta: Opciones = { limit: 10, windowMs: 15 * 60 * 1000 },
  porIp: Opciones = { limit: 100, windowMs: 24 * 60 * 60 * 1000 },
  porCorreo: Opciones = { limit: 20, windowMs: 60 * 60 * 1000 },
): RequestHandler[] {
  return [
    rateLimit({ ...base(porCuenta),
      identifier: 'login-cuenta', keyGenerator: clave, ...almacenDe('login-cuenta') }),
    rateLimit({ ...base(porIp),
      identifier: 'login-ip', keyGenerator: (req) => ipKeyGenerator(req.ip ?? ''), ...almacenDe('login-ip') }),
    rateLimit({ ...base(porCorreo),
      identifier: 'login-correo', keyGenerator: correoDe, ...almacenDe('login-correo') }),
  ];
}

// Límite general por IP, con la política contraria a la del login: si Redis falla, las peticiones pasan.
export function limiteGeneral(o: Opciones = { limit: Number(process.env.LIMITE_GENERAL ?? 300), windowMs: 60_000 }): RequestHandler {
  return rateLimit({
    ...o,
    identifier: 'general',
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    passOnStoreError: true,
    keyGenerator: (req) => ipKeyGenerator(req.ip ?? ''),
    handler: alExceder,
    ...almacenDe('general'),
  });
}

// El registro no tenía límite: por IP, y si Redis falla, pasa.
// `prefijo` separa los contadores de una instancia de otra: los tests lo usan para no compartirlos.
export function limiteDeRegistro(
  { prefijo = '', ...o }: Opciones & { prefijo?: string } = { limit: 10, windowMs: 60 * 60 * 1000 },
): RequestHandler {
  return rateLimit({
    ...o,
    identifier: 'registro',
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    passOnStoreError: true,
    keyGenerator: (req) => ipKeyGenerator(req.ip ?? ''),
    handler: alExceder,
    ...almacenDe(`registro${prefijo}`),
  });
}
