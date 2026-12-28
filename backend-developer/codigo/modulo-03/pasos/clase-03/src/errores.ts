import type { ErrorRequestHandler, Request, RequestHandler } from 'express';

const RAIZ = 'https://taquilla.example/problemas/';
const TIPO = 'application/problem+json';

type Problema = {
  status: number;
  tipo: string;
  titulo: string;
  detalle?: string;
  extra?: Record<string, unknown>;
};

export class ErrorHttp extends Error {
  problema: Problema;

  constructor(problema: Problema) {
    super(problema.detalle ?? problema.titulo);
    this.problema = problema;
  }
}

type ErrorDeCampo = { pointer: string; detail: string };

// Un tipo por clase de problema: el título no cambia de una vez a otra.
export const problemas = {
  jsonNoValido: () =>
    new ErrorHttp({
      status: 400,
      tipo: 'json-no-valido',
      titulo: 'El cuerpo no es JSON válido',
    }),
  validacion: (errors: ErrorDeCampo[]) =>
    new ErrorHttp({
      status: 422,
      tipo: 'validacion',
      titulo: 'Los datos no cumplen el contrato',
      detalle: `${errors.length} campo(s) con errores`,
      extra: { errors },
    }),
  noEncontrado: (detalle: string) =>
    new ErrorHttp({
      status: 404,
      tipo: 'no-encontrado',
      titulo: 'No existe lo que pides',
      detalle,
    }),
};

// Traduce lo que lanzan las librerías a un ErrorHttp.
function aErrorHttp(err: { type?: unknown }): ErrorHttp {
  if (err instanceof ErrorHttp) return err;
  if (err?.type === 'entity.parse.failed') return problemas.jsonNoValido();
  return new ErrorHttp({
    status: 500,
    tipo: 'error-interno',
    titulo: 'Error interno',
  });
}

function cuerpoDe(p: Problema, req: Request) {
  return {
    type: RAIZ + p.tipo,
    title: p.titulo,
    status: p.status,
    ...(p.detalle ? { detail: p.detalle } : {}),
    instance: req.originalUrl,
    requestId: req.id,
    ...p.extra,
  };
}

export const rutaNoEncontrada: RequestHandler = (req, _res, next) => {
  next(problemas.noEncontrado(`No hay nada en ${req.method} ${req.path}`));
};

// Cuatro parámetros: así Express sabe que es un manejador de errores.
export const manejadorDeErrores: ErrorRequestHandler = (
  err, req, res, next,
) => {
  if (res.headersSent) return next(err);
  const { problema } = aErrorHttp(err);
  if (problema.status >= 500) {
    res.err = err instanceof Error ? err : new Error(String(err));
  }
  res.status(problema.status).type(TIPO).json(cuerpoDe(problema, req));
};
