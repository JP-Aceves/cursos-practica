import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { pool } from '../db.ts';
import type { Rol } from './usuarios.ts';

export type UsuarioSesion = { id: string; email: string; rol: Rol; sesionId: string };

// La costura del módulo 06: Redis implementará esta misma interfaz.
export interface AlmacenDeSesiones {
  crear(usuarioId: string): Promise<string>; // devuelve el token que viaja en la cookie
  leer(token: string | undefined): Promise<UsuarioSesion | undefined>;
  cerrar(sesionId: string): Promise<void>;
  cerrarLasDemas(usuarioId: string, conservar: string): Promise<void>;
}

const sha256 = (texto: string) => createHash('sha256').update(texto).digest();
const FORMA = /^([A-Za-z0-9_-]{22})\.([A-Za-z0-9_-]{43})$/; // 16 y 32 bytes en base64url

// La consulta ya filtra las dos caducidades: la absoluta y la de inactividad.
const BUSCAR = `SELECT s.secreto_hash, u.id AS "usuarioId", u.email, u.rol
  FROM sesiones s JOIN usuarios u ON u.id = s.usuario_id
  WHERE s.id = $1 AND s.expira_en > now()
    AND s.ultimo_uso > now() - interval '30 minutes'`;

export const almacenPostgres: AlmacenDeSesiones = {
  async crear(usuarioId) {
    const id = randomBytes(16).toString('base64url');
    const secreto = randomBytes(32).toString('base64url');
    await pool.query(
      `INSERT INTO sesiones (id, usuario_id, secreto_hash, expira_en)
       VALUES ($1, $2, $3, now() + interval '8 hours')`,
      [id, usuarioId, sha256(secreto)],
    );
    return `${id}.${secreto}`;
  },

  async leer(token) {
    const partes = FORMA.exec(token ?? '');
    if (!partes) return undefined;
    const [, id, secreto] = partes;
    const { rows } = await pool.query(BUSCAR, [id]);
    const fila = rows[0];
    if (!fila || !timingSafeEqual(sha256(secreto!), fila.secreto_hash))
      return undefined;
    // Se anota el uso como mucho una vez por minuto: no hace falta una escritura por petición.
    await pool.query(
      "UPDATE sesiones SET ultimo_uso = now() WHERE id = $1 AND ultimo_uso < now() - interval '1 minute'",
      [id],
    );
    return { id: fila.usuarioId, email: fila.email, rol: fila.rol, sesionId: id! };
  },

  async cerrar(sesionId) {
    await pool.query('DELETE FROM sesiones WHERE id = $1', [sesionId]);
  },

  async cerrarLasDemas(usuarioId, conservar) {
    await pool.query('DELETE FROM sesiones WHERE usuario_id = $1 AND id <> $2', [usuarioId, conservar]);
  },
};

// Con «__Host-» el navegador exige Secure, Path=/ y ninguna Domain.
// En local sin HTTPS: COOKIE_SEGURA=false.
const segura = process.env.COOKIE_SEGURA !== 'false';
export const NOMBRE_COOKIE = segura ? '__Host-sid' : 'sid';
export const OPCIONES_COOKIE = {
  httpOnly: true, secure: segura, sameSite: 'strict', path: '/',
} as const;
