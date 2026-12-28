// Regla: una persona compra como mucho 10 entradas por evento. Dos compras de 2 con 8 ya compradas.
// Cada transacción lee el total, ve 8, decide que cabe e inserta una fila distinta: no hay choque de filas.
import { Pool } from 'pg';
import type { PoolClient } from 'pg';
import type { Nivel } from '../src/transaccion.ts';

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 4 });

async function probar(nivel: Nivel) {
  await pool.query('DELETE FROM compras');
  await pool.query('UPDATE eventos SET vendidas = 0, aforo = 1000 WHERE id = 1');
  const base = ['ana@example.com', 8];
  await pool.query(
    `INSERT INTO compras (evento_id, cantidad, email, total_centimos, clave, huella) VALUES (1, $2, $1, 0, 'base-' || $3::text, 'h')`,
    [...base, nivel],
  );

  const comprarDos = async (c: PoolClient, clave: string, leido: () => void, esperar: Promise<void>) => {
    await c.query(`BEGIN ISOLATION LEVEL ${nivel}`);
    const { rows } = await c.query("SELECT coalesce(sum(cantidad), 0)::int AS total FROM compras WHERE evento_id = 1 AND email = 'ana@example.com'");
    leido();
    await esperar; // las dos leen antes de que ninguna escriba
    if (rows[0].total + 2 > 10) throw new Error('supera el máximo');
    await c.query(`INSERT INTO compras (evento_id, cantidad, email, total_centimos, clave, huella) VALUES (1, 2, 'ana@example.com', 0, $1, 'h')`, [clave]);
    await c.query('COMMIT');
  };

  const [c1, c2] = await Promise.all([pool.connect(), pool.connect()]);
  let hechas = 0;
  let abrir!: () => void;
  const puerta = new Promise<void>((r) => (abrir = r));
  const leido = () => { if (++hechas === 2) abrir(); };
  const resultados = await Promise.allSettled([
    comprarDos(c1, `skew-1-${nivel}`, leido, puerta),
    comprarDos(c2, `skew-2-${nivel}`, leido, puerta),
  ]);
  for (const [c, r] of [[c1, resultados[0]], [c2, resultados[1]]] as const) {
    if (r!.status === 'rejected') await c.query('ROLLBACK');
    c.release();
  }
  const { rows } = await pool.query("SELECT sum(cantidad)::int AS total FROM compras WHERE email = 'ana@example.com'");
  const salida = resultados.map((r) => (r.status === 'fulfilled' ? 'confirmó' : (r.reason as { code?: string }).code ?? (r.reason as Error).message));
  console.log(nivel.padEnd(16), salida.join(' y '), `-> total de Ana: ${rows[0].total}`);
}

await probar('REPEATABLE READ');
await probar('SERIALIZABLE');
await pool.query('DELETE FROM compras');
await pool.end();
