import type { NextFunction, Request, Response } from 'express';
import { traducirErrorSql } from './errores-sql.ts';

const RAIZ = 'https://taquilla.example/problemas/';

type Campos = {
  status: number;
  tipo: string;
  titulo: string;
  detalle?: string;
  extra?: Record<string, unknown>;
};

export class ErrorHttp extends Error {
  status: number;
  tipo: string;
  titulo: string;
  detalle: string | undefined;
  extra: Record<string, unknown>;

  constructor({ status, tipo, titulo, detalle, extra = {} }: Campos) {
    super(detalle ?? titulo);
    this.status = status;
    this.tipo = tipo;
    this.titulo = titulo;
    this.detalle = detalle;
    this.extra = extra;
  }
}

// Un tipo por clase de problema: el título no cambia entre una vez y otra.
export const problemas = {
  jsonNoValido: () =>
    new ErrorHttp({ status: 400, tipo: 'json-no-valido', titulo: 'El cuerpo no es JSON válido' }),
  validacion: (errors: { pointer?: string; parameter?: string; detail: string }[]) =>
    new ErrorHttp({
      status: 422,
      tipo: 'validacion',
      titulo: 'Los datos no cumplen el contrato',
      detalle: `${errors.length} campo(s) con errores`,
      extra: { errors },
    }),
  noEncontrado: (detalle: string) =>
    new ErrorHttp({ status: 404, tipo: 'no-encontrado', titulo: 'No existe lo que pides', detalle }),
  noAutenticado: () =>
    new ErrorHttp({ status: 401, tipo: 'no-autenticado', titulo: 'Hace falta iniciar sesión' }),
  credencialesNoValidas: () =>
    new ErrorHttp({ status: 401, tipo: 'credenciales-no-validas', titulo: 'Correo o contraseña incorrectos' }),
  prohibido: () =>
    new ErrorHttp({ status: 403, tipo: 'prohibido', titulo: 'No tienes permiso para esto' }),
  origenNoPermitido: () =>
    new ErrorHttp({ status: 403, tipo: 'origen-no-permitido', titulo: 'Origen no permitido' }),
  demasiadasPeticiones: () =>
    new ErrorHttp({ status: 429, tipo: 'demasiadas-peticiones', titulo: 'Demasiados intentos', detalle: 'Espera antes de volver a intentarlo' }),
  conflicto: (tipo: string, titulo: string, detalle: string) =>
    new ErrorHttp({ status: 409, tipo, titulo, detalle }),
};

function aErrorHttp(err: unknown): ErrorHttp {
  if (err instanceof ErrorHttp) return err;
  const deSql = traducirErrorSql(err);
  if (deSql) return new ErrorHttp(deSql);
  const tipo = typeof err === 'object' && err !== null && 'type' in err ? err.type : undefined;
  if (tipo === 'entity.parse.failed') return problemas.jsonNoValido();
  if (tipo === 'entity.too.large') {
    return new ErrorHttp({ status: 413, tipo: 'cuerpo-demasiado-grande', titulo: 'El cuerpo es demasiado grande' });
  }
  return new ErrorHttp({ status: 500, tipo: 'error-interno', titulo: 'Error interno' });
}

export function rutaNoEncontrada(req: Request, _res: Response, next: NextFunction) {
  next(problemas.noEncontrado(`No hay nada en ${req.method} ${req.path}`));
}

// Cuatro parámetros: así Express sabe que es un manejador de errores.
export function manejadorDeErrores(err: unknown, req: Request, res: Response, next: NextFunction) {
  if (res.headersSent) return next(err);
  const e = aErrorHttp(err);
  if (e.status >= 500) res.err = err instanceof Error ? err : new Error(String(err));
  res
    .status(e.status)
    .type('application/problem+json')
    .json({
      type: RAIZ + e.tipo,
      title: e.titulo,
      status: e.status,
      ...(e.detalle ? { detail: e.detalle } : {}),
      instance: req.originalUrl,
      requestId: req.id,
      ...e.extra,
    });
}
