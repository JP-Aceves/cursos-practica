// Lo que devuelve pg: no todo lo numérico llega como number.
import { pool } from '../src/db.ts';

const { rows } = await pool.query(`
  SELECT 1::integer       AS entero,
         1::bigint        AS grande,
         count(*)         AS cuenta,
         12.50::numeric   AS decimal,
         now()            AS ahora,
         '{"a": 1}'::jsonb AS documento`);
for (const [columna, valor] of Object.entries(rows[0])) {
  console.log(columna.padEnd(10), typeof valor === 'object' ? valor!.constructor.name : typeof valor, JSON.stringify(valor));
}
await pool.end();
