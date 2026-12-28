import { createHash } from 'node:crypto';
import type { RequestHandler, Response } from 'express';
import { problemas } from './errores.ts';

const VIGENCIA_MS = 24 * 60 * 60 * 1000;

type Guardada = {
  status: number;
  cuerpo: unknown;
  location: string | undefined;
  caduca: number;
};
type Registro = { clave: string; huella: string; terminada?: Guardada };

// En memoria: se pierde al reiniciar. El módulo 04 la guarda en PostgreSQL.
const registros = new Map<string, Registro>();

function leerClave(valor: string | undefined): string {
  const clave = valor?.trim().replace(/^"(.*)"$/, '$1');
  if (!clave) throw problemas.faltaClave();
  if (clave.length < 8 || clave.length > 255) {
    throw problemas.claveNoValida();
  }
  return clave;
}

const huellaDe = (cuerpo: unknown) =>
  createHash('sha256').update(JSON.stringify(cuerpo ?? null)).digest('hex');

function purgarCaducadas(ahora: number) {
  for (const [clave, { terminada }] of registros) {
    if (terminada && terminada.caduca < ahora) registros.delete(clave);
  }
}

// Un reintento recibe la respuesta guardada, si el cuerpo es el mismo.
function repetir(previa: Registro, huella: string, res: Response) {
  if (previa.huella !== huella) throw problemas.claveReutilizada();
  if (!previa.terminada) throw problemas.peticionEnCurso();
  const { status, cuerpo, location } = previa.terminada;
  if (location) res.location(location);
  res.status(status).json(cuerpo);
}

function guardar(registro: Registro, res: Response, cuerpo: unknown) {
  const caduca = Date.now() + VIGENCIA_MS;
  const location = res.get('Location');
  const status = res.statusCode;
  registro.terminada = { status, cuerpo, location, caduca };
}

// Un registro sin respuesta guardada se borra: el reintento se ejecuta.
function liberar(registro: Registro) {
  const { clave } = registro;
  if (!registro.terminada && registros.get(clave) === registro) {
    registros.delete(clave);
  }
}

function guardarAlResponder(registro: Registro, res: Response) {
  const responder = res.json.bind(res);
  res.json = (cuerpo) => {
    const exito = res.statusCode >= 200 && res.statusCode < 300;
    if (exito) guardar(registro, res, cuerpo);
    else liberar(registro);
    return responder(cuerpo);
  };
  res.on('close', () => liberar(registro));
}

export const idempotencia: RequestHandler = (req, res, next) => {
  const clave = leerClave(req.get('Idempotency-Key'));
  const huella = huellaDe(req.body);
  purgarCaducadas(Date.now());
  const previa = registros.get(clave);
  if (previa) return repetir(previa, huella, res);
  const registro: Registro = { clave, huella };
  registros.set(clave, registro);
  guardarAlResponder(registro, res);
  next();
};
