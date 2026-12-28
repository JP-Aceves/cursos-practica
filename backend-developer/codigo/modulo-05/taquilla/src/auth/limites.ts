import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import type { Request, RequestHandler } from 'express';
import { problemas } from '../errores.ts';

type Opciones = { limit: number; windowMs: number };
const correoDe = (req: Request) =>
  String(req.body?.email ?? '').trim().toLowerCase();
const clave = (req: Request) =>
  `${ipKeyGenerator(req.ip ?? '')}|${correoDe(req)}`;
const alExceder: RequestHandler = (_req, _res, next) =>
  next(problemas.demasiadasPeticiones());

const base = (o: Opciones) => ({
  ...o,
  skipSuccessfulRequests: true, // solo cuentan los fallos
  standardHeaders: 'draft-8' as const,
  legacyHeaders: false,
  handler: alExceder,
});

// Dos límites, como propone la guía de Express: mismos usuario e IP, y todos los fallos de una IP.
export function limitesDeLogin(
  porCuenta: Opciones = { limit: 10, windowMs: 15 * 60 * 1000 },
  porIp: Opciones = { limit: 100, windowMs: 24 * 60 * 60 * 1000 },
): RequestHandler[] {
  return [
    rateLimit({ ...base(porCuenta),
      identifier: 'login-cuenta', keyGenerator: clave }),
    rateLimit({ ...base(porIp),
      identifier: 'login-ip', keyGenerator: (req) => ipKeyGenerator(req.ip ?? '') }),
  ];
}
