// Dos transacciones suben el aforo de un evento y bajan el de otro: primero en orden cruzado, después por id.
import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 4 });

async function turno(primero: number, segundo: number): Promise<string> {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    await c.query('UPDATE eventos SET aforo = aforo + 1 WHERE id = $1', [primero]);
    await new Promise((r) => setTimeout(r, 200)); // da tiempo a que la otra bloquee su primera fila
    await c.query('UPDATE eventos SET aforo = aforo - 1 WHERE id = $1', [segundo]);
    await c.query('COMMIT');
    return 'confirmó';
  } catch (err) {
    await c.query('ROLLBACK');
    return `${(err as { code?: string }).code}: ${(err as Error).message}`;
  } finally {
    c.release();
  }
}

console.log('orden cruzado, (1, 2) y (2, 1):');
console.log(await Promise.all([turno(1, 2), turno(2, 1)]));
console.log('los dos por id ascendente, (1, 2) y (1, 2):');
console.log(await Promise.all([turno(1, 2), turno(1, 2)]));
await pool.end();
