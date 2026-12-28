import { expect, it } from 'vitest';
import { pool } from '../../src/db.ts';
import { sembrarEvento } from '../../soporte/ayuda.ts';

it('tres eventos sembrados son tres filas', async () => {
  for (let i = 0; i < 3; i++) await sembrarEvento({ nombre: `uno-${i}` });
  const { rows } = await pool.query('SELECT count(*)::int AS n FROM eventos');
  expect(rows[0].n).toBe(3);
});
