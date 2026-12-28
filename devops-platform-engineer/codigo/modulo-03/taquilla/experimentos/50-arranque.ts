// Arranca un PostgreSQL 18 con Testcontainers y mide cuánto tarda en estar listo.
import pg from 'pg';
import { PostgreSqlContainer } from '@testcontainers/postgresql';

const t0 = performance.now();
const contenedor = await new PostgreSqlContainer('postgres:18').start();
const listo = performance.now() - t0;
const db = new pg.Client({ connectionString: contenedor.getConnectionUri() });
await db.connect();
const { rows } = await db.query('SELECT version()');
console.log(rows[0].version.slice(0, 32));
console.log(`host ${contenedor.getHost()}, listo en ${Math.round(listo)} ms`);
await db.end();
await contenedor.stop();
