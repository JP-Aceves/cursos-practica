import { Router } from 'express';
import { problemas } from '../errores.ts';
import { CambioDeContrasena, Login, Registro } from '../esquemas.ts';
import { validar } from '../validar.ts';
import { conSesion, publico, usuarioDe } from './middleware.ts';
import { hashPassword, necesitaRehash, verifyPassword } from './password.ts';
import { validarContrasena } from './politica.ts';
import { almacen } from './almacen.ts';
import { NOMBRE_COOKIE, OPCIONES_COOKIE } from './sesiones.ts';
import { buscarPorEmail, buscarPorId, cambiarHash, crearUsuario } from './usuarios.ts';
import type { RequestHandler } from 'express';

const MENSAJES = {
  corta: 'Mínimo 15 caracteres',
  larga: 'Máximo 64 caracteres',
  filtrada: 'Es una contraseña conocida: elige otra',
} as const;

function comprobarPolitica(plana: string, puntero: string) {
  const r = validarContrasena(plana);
  if (!r.valida) throw problemas.validacion([{ pointer: puntero, detail: MENSAJES[r.motivo] }]);
}

// Un hash del coste actual para gastar el mismo tiempo cuando el correo no existe.
const hashDeRelleno = await hashPassword('nadie usa esta contraseña');

export function rutasAuth(limitadores: RequestHandler[] = [], registro: RequestHandler[] = []) {
  const rutas = Router();

  rutas.post('/registro', publico, ...registro, async (req, res) => {
    const { email, contrasena } = validar(Registro, req.body);
    comprobarPolitica(contrasena, '#/contrasena');
    const usuario = await crearUsuario(email, await hashPassword(contrasena)); // 23505 -> 409
    res.status(201).location('/auth/yo').json(usuario);
  });

  rutas.post('/login', publico, ...limitadores, async (req, res) => {
    const { email, contrasena } = validar(Login, req.body);
    const usuario = await buscarPorEmail(email);
    const ok = await verifyPassword(contrasena,
      usuario?.passwordHash ?? hashDeRelleno);
    if (!usuario || !ok) throw problemas.credencialesNoValidas();
    if (necesitaRehash(usuario.passwordHash))
      await cambiarHash(usuario.id, await hashPassword(contrasena));
    // Sesión nueva en cada login; si traía una, se cierra.
    const anterior = await almacen.leer(
      req.cookies?.[NOMBRE_COOKIE]);
    if (anterior) await almacen.cerrar(anterior.sesionId);
    const token = await almacen.crear(usuario.id);
    res.cookie(NOMBRE_COOKIE, token, OPCIONES_COOKIE);
    res.json({ id: usuario.id, email: usuario.email,
      rol: usuario.rol });
  });

  rutas.post('/logout', conSesion, async (_req, res) => {
    // Borrar la cookie sola no basta: se borra la fila.
    await almacen.cerrar(usuarioDe(res).sesionId);
    res.clearCookie(NOMBRE_COOKIE, OPCIONES_COOKIE).status(204).end();
  });

  rutas.get('/yo', conSesion, (_req, res) => {
    const { id, email, rol } = usuarioDe(res);
    res.json({ id, email, rol });
  });

  rutas.post('/contrasena', conSesion, async (req, res) => {
    const { actual, nueva } = validar(CambioDeContrasena, req.body);
    const sesion = usuarioDe(res);
    const usuario = await buscarPorId(sesion.id);
    if (!usuario || !(await verifyPassword(actual, usuario.passwordHash))) throw problemas.credencialesNoValidas();
    comprobarPolitica(nueva, '#/nueva');
    await cambiarHash(usuario.id, await hashPassword(nueva));
    await almacen.cerrarLasDemas(usuario.id, sesion.sesionId);
    res.status(204).end();
  });

  return rutas;
}
