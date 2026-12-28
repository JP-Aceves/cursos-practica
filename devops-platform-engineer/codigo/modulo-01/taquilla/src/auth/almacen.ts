// El almacén de sesiones que usa Taquilla: Redis si SESIONES=redis y hay servidor; si no, PostgreSQL.
import { redisDatos } from '../redis.ts';
import { almacenPostgres } from './sesiones.ts';
import type { AlmacenDeSesiones } from './sesiones.ts';
import { almacenDeRedis } from './sesiones-redis.ts';

export const almacen: AlmacenDeSesiones =
  process.env.SESIONES === 'redis' && redisDatos ? almacenDeRedis(redisDatos) : almacenPostgres;
