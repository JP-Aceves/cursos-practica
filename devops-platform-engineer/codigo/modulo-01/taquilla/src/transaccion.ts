import type { PoolClient } from 'pg';
import { pool } from './db.ts';

// Una lista cerrada: el nivel se pega en el texto del SQL, así que nunca viene del usuario.
export const NIVELES = ['READ COMMITTED', 'REPEATABLE READ', 'SERIALIZABLE'] as const;
export type Nivel = (typeof NIVELES)[number];

export async function enTransaccion<T>(
  fn: (cliente: PoolClient) => Promise<T>,
  nivel: Nivel = 'READ COMMITTED',
): Promise<T> {
  const cliente = await pool.connect();
  try {
    await cliente.query(`BEGIN ISOLATION LEVEL ${nivel}`);
    const resultado = await fn(cliente);
    await cliente.query('COMMIT');
    return resultado;
  } catch (err) {
    await cliente.query('ROLLBACK');
    throw err;
  } finally {
    cliente.release(); // sin esto, el pool se agota
  }
}
