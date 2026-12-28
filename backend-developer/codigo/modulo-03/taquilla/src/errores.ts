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

type ErrorDeCampo = { pointer?: string; parameter?: string; detail: string };

// Un tipo por clase de problema: el título no cambia de una vez a otra.
export const problemas = {
  jsonNoValido: () =>
    new ErrorHttp({
      status: 400,
      tipo: 'json-no-valido',
      titulo: 'El cuerpo no es JSON válido',
    }),
  faltaClave: () =>
    new ErrorHttp({
      status: 400,
      tipo: 'falta-idempotency-key',
      titulo: 'Falta la cabecera Idempotency-Key',
      detalle: 'POST /compras exige una clave única por intento',
    }),
  claveNoValida: () =>
    new ErrorHttp({
      status: 400,
      tipo: 'idempotency-key-no-valida',
      titulo: 'La clave de idempotencia no es válida',
      detalle: 'Debe tener entre 8 y 255 caracteres',
    }),
  validacion: (errors: ErrorDeCampo[]) =>
    new ErrorHttp({
      status: 422,
      tipo: 'validacion',
      titulo: 'Los datos no cumplen el contrato',
      detalle: `${errors.length} campo(s) con errores`,
      extra: { errors },
    }),
  claveReutilizada: () =>
    new ErrorHttp({
      status: 422,
      tipo: 'clave-reutilizada',
      titulo: 'La clave ya se usó con otro cuerpo',
      detalle: 'Una clave solo vale para una petición',
    }),
  noEncontrado: (detalle: string) =>
    new ErrorHttp({
      status: 404,
      tipo: 'no-encontrado',
      titulo: 'No existe lo que pides',
      detalle,
    }),
  conflicto: (tipo: string, titulo: string, detalle: string) =>
    new ErrorHttp({ status: 409, tipo, titulo, detalle }),
  peticionEnCurso: () =>
    problemas.conflicto(
      'peticion-en-curso',
      'Hay una petición en curso con esa clave',
      'Espera a que termine y repite',
    ),
  versionObsoleta: () =>
    new ErrorHttp({
      status: 412,
      tipo: 'version-obsoleta',
      titulo: 'El evento ha cambiado',
      detalle: 'Vuelve a leerlo y repite el cambio con su ETag nuevo',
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
