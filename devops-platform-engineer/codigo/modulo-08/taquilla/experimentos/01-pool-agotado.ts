// Con max: 2 y tres connect() sin release(), el tercero espera hasta que vence connectionTimeoutMillis.
import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2, connectionTimeoutMillis: 1_000 });

const a = await pool.connect();
const b = await pool.connect();
console.log('ocupados', { total: pool.totalCount, libres: pool.idleCount, esperando: pool.waitingCount });

const espera = pool.connect(); // no hay cliente libre: se pone en la cola
console.log('tercero en cola', { total: pool.totalCount, libres: pool.idleCount, esperando: pool.waitingCount });
const inicio = performance.now();
try {
  await espera;
} catch (err) {
  console.log(`el tercero falló a los ${Math.round(performance.now() - inicio)} ms:`, (err as Error).message);
}

a.release();
b.release();
await pool.end();
