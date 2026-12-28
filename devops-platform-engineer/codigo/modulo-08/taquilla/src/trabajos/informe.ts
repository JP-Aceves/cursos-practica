import { pool } from '../db.ts';

// El informe diario: cuántas compras hubo en las últimas 24 horas
export async function informeDiario(): Promise<{ compras: number; entradas: number }> {
  const { rows } = await pool.query(
    `SELECT count(*)::int AS compras, coalesce(sum(cantidad), 0)::int AS entradas
     FROM compras WHERE creada_en > now() - interval '24 hours'`,
  );
  return rows[0];
}
