// Antes de cada fichero de test, en su mismo proceso. Cada fichero tiene su
// base de PostgreSQL (copia de la plantilla) y una base de Redis para él,
// y cada test empieza con las dos vacías.
import { randomUUID } from 'node:crypto';
import nock from 'nock';
import pg from 'pg';
import { createClient } from 'redis';
import { afterAll, afterEach, beforeAll, beforeEach, inject } from 'vitest';
import './sesiones-en-postgres.ts';

const nombre = `t_${randomUUID().replaceAll('-', '')}`;
const administracion = inject('urlDeAdministracion');
const urlDeRedis = inject('urlDeRedis');

// Redis tiene 16 bases numeradas. Cada fichero reserva una libre (de la 1
// a la 15) en la 0: su FLUSHDB solo vacía lo suyo aunque otros corran a la vez.
const reservas = createClient({ url: urlDeRedis });
await reservas.connect();
async function reservarBaseDeRedis(): Promise<number> {
  for (;;) {
    for (let n = 1; n < 16; n++) {
      const clave = `reserva:${n}`;
      if (await reservas.set(clave, nombre, { NX: true, EX: 300 })) return n;
    }
    await new Promise((ok) => setTimeout(ok, 100));
  }
}
const baseDeRedis = await reservarBaseDeRedis();

// Antes de importar nada de src/: db.ts y redis.ts leen esto al cargarse
process.env.DATABASE_URL = administracion.replace('/postgres', `/${nombre}`);
process.env.REDIS_URL = `${urlDeRedis}/${baseDeRedis}`;
process.env.REDIS_DATOS_URL = process.env.REDIS_URL;

const TABLAS = 'usuarios, eventos, compras, sesiones, correos_enviados';
let sql: pg.Client;
const redis = createClient({ url: process.env.REDIS_URL });

// Ninguna petición HTTP sale si no la simula nock. Supertest sí habla con su
// app. PostgreSQL y Redis usan TCP, no http: nock no los toca.
beforeAll(() => {
  nock.disableNetConnect();
  nock.enableNetConnect('127.0.0.1');
});
afterEach(() => {
  nock.cleanAll(); // las simulaciones de un test no pasan al siguiente
});

beforeAll(async () => {
  const admin = new pg.Client({ connectionString: administracion });
  await admin.connect();
  await admin.query(`CREATE DATABASE ${nombre} TEMPLATE plantilla`);
  await admin.end();
  sql = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await sql.connect();
  await redis.connect();
});

beforeEach(async () => {
  await sql.query(`TRUNCATE ${TABLAS} RESTART IDENTITY CASCADE`);
  await redis.flushDb();
});

afterAll(async () => {
  await sql.end();
  await redis.close();
  await reservas.del(`reserva:${baseDeRedis}`);
  await reservas.close();
  // Imports dinámicos: las variables de arriba ya están puestas al cargarlos
  const [{ pool }, { cerrarCola }, { cerrarRedis }] = await Promise.all([
    import('../src/db.ts'),
    import('../src/colas.ts'),
    import('../src/redis.ts'),
  ]);
  await cerrarCola();
  await cerrarRedis();
  await pool.end();
});
