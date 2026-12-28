// Tras un error dentro de una transacción, PostgreSQL rechaza todo hasta el ROLLBACK.
import { pool } from '../src/db.ts';

const c = await pool.connect();
try {
  await c.query('BEGIN');
  try {
    await c.query('UPDATE eventos SET vendidas = aforo + 1 WHERE id = 1'); // rompe un CHECK
  } catch (err) {
    console.log('primer error:', (err as { code: string }).code);
  }
  try {
    await c.query('SELECT 1'); // una consulta inocente, en la misma transacción
  } catch (err) {
    console.log('después:', (err as { code: string }).code, (err as Error).message);
  }
  await c.query('ROLLBACK');
  console.log('tras ROLLBACK:', (await c.query('SELECT 1 AS uno')).rows[0]);
} finally {
  c.release();
}
await pool.end();
