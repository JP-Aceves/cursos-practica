import { expect, it } from 'vitest';
import { pool } from '../../src/db.ts';
import { sembrarEvento } from '../../soporte/ayuda.ts';

it('dos eventos sembrados son dos filas', async () => {
  for (let i = 0; i < 2; i++) await sembrarEvento({ nombre: `dos-${i}` });
  const { rows } = await pool.query('SELECT count(*)::int AS n FROM eventos');
  expect(rows[0].n).toBe(2);
});
