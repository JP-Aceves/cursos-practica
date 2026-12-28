// Aplica en orden las migraciones de migraciones/ que la base aún no tiene.
import { readdir, readFile } from 'node:fs/promises';
import type { PoolClient } from 'pg';
import { pool } from '../src/db.ts';

const carpeta = new URL('../migraciones/', import.meta.url);
const CERROJO = 4242; // bloqueo de aviso: que dos instancias no migren a la vez

// pg_try_advisory_lock no espera dentro de una sentencia: se reintenta cada 200 ms.
// Con pg_advisory_lock, una instancia esperando bloquearía
// el CREATE INDEX CONCURRENTLY de la otra.
async function esperarElCerrojo(c: PoolClient) {
  for (;;) {
    const { rows } = await c.query('SELECT pg_try_advisory_lock($1) AS ok', [CERROJO]);
    if (rows[0].ok) return;
    await new Promise((r) => setTimeout(r, 200));
  }
}

const cliente = await pool.connect();
try {
  await esperarElCerrojo(cliente);
  await cliente.query(`CREATE TABLE IF NOT EXISTS migraciones_aplicadas (
    nombre      text        PRIMARY KEY,
    aplicada_en timestamptz NOT NULL DEFAULT now()
  )`);
  const { rows } = await cliente.query<{ nombre: string }>(
    'SELECT nombre FROM migraciones_aplicadas',
  );
  const hechas = new Set(rows.map((f) => f.nombre));

  const ficheros = (await readdir(carpeta)).filter((f) => f.endsWith('.sql')).sort();
  for (const fichero of ficheros) {
    if (hechas.has(fichero)) continue;
    const sql = await readFile(new URL(fichero, carpeta), 'utf8');
    // CREATE INDEX CONCURRENTLY no admite transacción: «-- sin-transaccion» la evita.
    const conTransaccion = !sql.startsWith('-- sin-transaccion');
    try {
      if (conTransaccion) {
        await cliente.query('BEGIN');
        // Si espera un bloqueo más de 5 s, falla en vez de formar cola delante de la API.
        await cliente.query("SET LOCAL lock_timeout = '5s'");
      }
      await cliente.query(sql);
      await cliente.query('INSERT INTO migraciones_aplicadas (nombre) VALUES ($1)', [fichero]);
      if (conTransaccion) await cliente.query('COMMIT');
      console.log(`aplicada ${fichero}`);
    } catch (err) {
      if (conTransaccion) await cliente.query('ROLLBACK');
      throw err;
    }
  }
  if (ficheros.every((f) => hechas.has(f))) console.log('nada que aplicar');
} finally {
  await cliente.query('SELECT pg_advisory_unlock($1)', [CERROJO]);
  cliente.release();
  await pool.end();
}
