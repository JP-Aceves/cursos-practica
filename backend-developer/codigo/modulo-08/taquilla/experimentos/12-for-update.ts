// Dos compras de la última entrada: la segunda espera en el FOR UPDATE hasta que la primera confirme.
import { pool } from '../src/db.ts';

await pool.query('UPDATE eventos SET aforo = 10, vendidas = 9 WHERE id = 2');
const inicio = performance.now();
const marca = (quien: string, texto: string) =>
  console.log(`${String(Math.round(performance.now() - inicio)).padStart(4)} ms  ${quien}  ${texto}`);

async function comprar(quien: string, pausa: number) {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    marca(quien, 'pide SELECT ... FOR UPDATE');
    const { rows } = await c.query('SELECT aforo - vendidas AS quedan FROM eventos WHERE id = 2 FOR UPDATE');
    marca(quien, `obtiene la fila: quedan ${rows[0].quedan}`);
    await new Promise((r) => setTimeout(r, pausa));
    if (rows[0].quedan > 0) {
      await c.query('UPDATE eventos SET vendidas = vendidas + 1 WHERE id = 2');
      await c.query('COMMIT');
      marca(quien, 'COMMIT: vende la entrada');
    } else {
      await c.query('ROLLBACK');
      marca(quien, 'ROLLBACK: no quedan');
    }
  } finally {
    c.release();
  }
}

// C lee con un SELECT normal mientras A tiene la fila bloqueada.
async function leer() {
  await new Promise((r) => setTimeout(r, 150));
  marca('C', 'pide un SELECT normal');
  const { rows } = await pool.query('SELECT vendidas FROM eventos WHERE id = 2');
  marca('C', `lo recibe sin esperar: vendidas ${rows[0].vendidas}`);
}

await Promise.all([
  comprar('A', 300),
  new Promise((r) => setTimeout(r, 50)).then(() => comprar('B', 0)),
  leer(),
]);
await pool.query('UPDATE eventos SET aforo = 40, vendidas = 0 WHERE id = 2');
await pool.end();
