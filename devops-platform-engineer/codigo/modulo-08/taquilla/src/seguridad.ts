import cors from 'cors';
import helmet from 'helmet';
import type { Express, NextFunction, Request, Response } from 'express';
import { problemas } from './errores.ts';

// Los orígenes que pueden llamar con la cookie. Nunca «*»: con credenciales, CORS no lo admite.
export function origenesPermitidos(): string[] {
  return (process.env.ORIGENES_PERMITIDOS ?? '').split(',').map((o) => o.trim()).filter(Boolean);
}

const SEGUROS = new Set(['GET', 'HEAD', 'OPTIONS']);

// Defensa en profundidad contra CSRF: SameSite=Strict ya frena la cookie;
// aquí se rechaza el origen ajeno.
export function exigirOrigenPropio(permitidos: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const origen = req.get('origin');
    const propio = !origen || permitidos.includes(origen);
    if (SEGUROS.has(req.method) || propio) return next();
    next(problemas.origenNoPermitido());
  };
}

export function endurecer(app: Express) {
  const permitidos = origenesPermitidos();
  const proxies = process.env.TRUST_PROXY;
  if (proxies) app.set('trust proxy', Number(proxies));
  app.use(helmet());
  app.use(cors({
    origin: permitidos.length ? permitidos : false,
    credentials: true,
  }));
  app.use(exigirOrigenPropio(permitidos));
}
