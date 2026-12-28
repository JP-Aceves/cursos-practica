import type { ErrorRequestHandler, RequestHandler } from 'express';

export class ErrorHttp extends Error {
  status: number;

  constructor(status: number, mensaje: string) {
    super(mensaje);
    this.status = status;
  }
}

function estadoDe(err: unknown): number {
  if (err instanceof ErrorHttp) return err.status;
  if (typeof err === 'object' && err !== null && 'status' in err) {
    const { status } = err;
    if (typeof status === 'number' && status >= 400 && status < 500) {
      return status;
    }
  }
  return 500;
}

export const rutaNoEncontrada: RequestHandler = (_req, _res, next) => {
  next(new ErrorHttp(404, 'No existe esa ruta'));
};

// Cuatro parámetros: así Express sabe que es un manejador de errores.
export const manejadorDeErrores: ErrorRequestHandler = (
  err, req, res, next,
) => {
  if (res.headersSent) return next(err);
  const status = estadoDe(err);
  if (status >= 500) {
    res.err = err instanceof Error ? err : new Error(String(err));
  }
  const error = status >= 500 ? 'Error interno' : err.message;
  res.status(status).json({ error, status, requestId: req.id });
};
