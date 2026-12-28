// La sesión en Redis tras la misma interfaz que la de PostgreSQL (sesiones.ts).
// Una clave por sesión, con TTL de inactividad; un conjunto por usuario para cerrar las demás.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { ClienteRedis } from '../redis.ts';
import { buscarPorId } from './usuarios.ts';
import type { AlmacenDeSesiones, UsuarioSesion } from './sesiones.ts';

const INACTIVIDAD_MS = 30 * 60 * 1000;
const ABSOLUTA_MS = 8 * 60 * 60 * 1000;
const sha256 = (texto: string) => createHash('sha256').update(texto).digest('hex');
const FORMA = /^([A-Za-z0-9_-]{22})\.([A-Za-z0-9_-]{43})$/; // 16 y 32 bytes en base64url

const claveDe = (id: string) => `sesion:${id}`;
const indiceDe = (usuarioId: string) => `sesiones:${usuarioId}`;

export function almacenDeRedis(redis: ClienteRedis, inactividadMs = INACTIVIDAD_MS, absolutaMs = ABSOLUTA_MS): AlmacenDeSesiones {
  return {
    async crear(usuarioId) {
      const usuario = await buscarPorId(usuarioId);
      if (!usuario) throw new Error('el usuario no existe');
      const id = randomBytes(16).toString('base64url');
      const secreto = randomBytes(32).toString('base64url');
      await redis
        .multi()
        .hSet(claveDe(id), {
          secretoHash: sha256(secreto), usuarioId, email: usuario.email, rol: usuario.rol,
          expiraEn: String(Date.now() + absolutaMs),
        })
        .pExpire(claveDe(id), Math.min(inactividadMs, absolutaMs))
        .sAdd(indiceDe(usuarioId), id)
        .pExpire(indiceDe(usuarioId), absolutaMs)
        .exec();
      return `${id}.${secreto}`;
    },

    async leer(token) {
      const partes = FORMA.exec(token ?? '');
      if (!partes) return undefined;
      const [, id, secreto] = partes;
      const sesion = await redis.hGetAll(claveDe(id!));
      if (!sesion.secretoHash) return undefined; // caducó, se cerró o no existe
      if (!timingSafeEqual(Buffer.from(sesion.secretoHash, 'hex'), Buffer.from(sha256(secreto!), 'hex'))) return undefined;
      const restante = Number(sesion.expiraEn) - Date.now();
      if (restante <= 0) {
        await redis.del(claveDe(id!));
        return undefined;
      }
      // Cada uso renueva la inactividad, sin pasar de la caducidad absoluta
      await redis.pExpire(claveDe(id!), Math.min(inactividadMs, restante));
      return { id: sesion.usuarioId!, email: sesion.email!, rol: sesion.rol as UsuarioSesion['rol'], sesionId: id! };
    },

    async cerrar(sesionId) {
      const usuarioId = await redis.hGet(claveDe(sesionId), 'usuarioId');
      await redis.del(claveDe(sesionId));
      if (usuarioId) await redis.sRem(indiceDe(usuarioId), sesionId);
    },

    async cerrarLasDemas(usuarioId, conservar) {
      const ids = (await redis.sMembers(indiceDe(usuarioId))).filter((id) => id !== conservar);
      if (ids.length === 0) return;
      await redis.del(ids.map(claveDe));
      await redis.sRem(indiceDe(usuarioId), ids);
    },
  };
}
