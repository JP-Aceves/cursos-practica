import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { RedisClientType } from 'redis';

export type UsuarioSesion = { id: string; email: string; rol: string; sesionId: string };

const sha256 = (texto: string) => createHash('sha256').update(texto).digest('hex');
const FORMA = /^([A-Za-z0-9_-]{22})\.([A-Za-z0-9_-]{43})$/;

export function almacenDeRedis(
  redis: RedisClientType,
  { inactividadS = 30 * 60, absolutaS = 8 * 3600 } = {},
) {
  const claveDe = (id: string) => `sesion:${id}`;
  const indiceDe = (usuarioId: string) => `sesiones:${usuarioId}`;

  return {
    async crear(usuario: { id: string; email: string; rol: string }) {
      const id = randomBytes(16).toString('base64url');
      const secreto = randomBytes(32).toString('base64url');
      const expiraEn = Date.now() + absolutaS * 1000; // en milisegundos
      await redis
        .multi()
        .hSet(claveDe(id), {
          secretoHash: sha256(secreto), usuarioId: usuario.id,
          email: usuario.email, rol: usuario.rol, expiraEn: String(expiraEn),
        })
        .pExpire(claveDe(id), Math.min(inactividadS, absolutaS) * 1000)
        .sAdd(indiceDe(usuario.id), id)
        .expire(indiceDe(usuario.id), absolutaS)
        .exec();
      return `${id}.${secreto}`;
    },

    async leer(token: string | undefined): Promise<UsuarioSesion | undefined> {
      const partes = FORMA.exec(token ?? '');
      if (!partes) return undefined;
      const [, id, secreto] = partes;
      const sesion = await redis.hGetAll(claveDe(id!));
      if (!sesion.secretoHash) return undefined; // caducó o no existe
      const esperado = Buffer.from(sesion.secretoHash, 'hex');
      const recibido = Buffer.from(sha256(secreto!), 'hex');
      if (!timingSafeEqual(esperado, recibido)) return undefined;
      const restante = Number(sesion.expiraEn) - Date.now(); // milisegundos
      if (restante <= 0) {
        await redis.del(claveDe(id!));
        return undefined;
      }
      // Cada uso renueva la inactividad, sin pasar nunca de la caducidad absoluta
      await redis.pExpire(claveDe(id!), Math.min(inactividadS * 1000, restante));
      return { id: sesion.usuarioId!, email: sesion.email!, rol: sesion.rol!, sesionId: id! };
    },

    async cerrar(sesionId: string) {
      const usuarioId = await redis.hGet(claveDe(sesionId), 'usuarioId');
      await redis.del(claveDe(sesionId));
      if (usuarioId) await redis.sRem(indiceDe(usuarioId), sesionId);
    },

    async cerrarLasDemas(usuarioId: string, conservar: string) {
      const ids = (await redis.sMembers(indiceDe(usuarioId))).filter((id) => id !== conservar);
      if (ids.length === 0) return;
      await redis.del(ids.map(claveDe));
      await redis.sRem(indiceDe(usuarioId), ids);
    },
  };
}
