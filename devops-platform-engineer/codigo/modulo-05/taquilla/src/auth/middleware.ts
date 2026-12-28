import type { Request, RequestHandler, Response } from 'express';
import { problemas } from '../errores.ts';
import { almacen } from './almacen.ts';
import { NOMBRE_COOKIE } from './sesiones.ts';
import type { UsuarioSesion } from './sesiones.ts';

// Cada ruta declara su permiso con uno de estos tres manejadores; un test comprueba que ninguna lo olvida.
export type Permiso = 'publico' | 'sesion' | 'admin';
type Declarado = RequestHandler & { permiso: Permiso };
const declarar = (permiso: Permiso, fn: RequestHandler): Declarado =>
  Object.assign(fn, { permiso });

async function autenticar(req: Request): Promise<UsuarioSesion> {
  const usuario = await almacen.leer(req.cookies?.[NOMBRE_COOKIE]);
  if (!usuario) throw problemas.noAutenticado();
  return usuario;
}

export const publico = declarar('publico', (_req, _res, next) => next());

export const conSesion = declarar('sesion', async (req, res, next) => {
  res.locals.usuario = await autenticar(req);
  next();
});

// El rol sale de la fila del usuario en la base, nunca de la petición.
export const soloAdmin = declarar('admin', async (req, res, next) => {
  const usuario = await autenticar(req);
  if (usuario.rol !== 'admin') throw problemas.prohibido();
  res.locals.usuario = usuario;
  next();
});

export const usuarioDe = (res: Response) => res.locals.usuario as UsuarioSesion;
