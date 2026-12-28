// La tercera forma: dos consultas, vengan los eventos que vengan. Los ids viajan como un array.
import { pool } from '../src/db.ts';

const { rows: eventos } = await pool.query(
  'SELECT id, nombre FROM eventos ORDER BY id LIMIT 10',
);
const ids = eventos.map((e) => e.id);

const { rows: cuentas } = await pool.query(
  `SELECT evento_id, count(*)::int AS compras
   FROM compras WHERE evento_id = ANY($1) GROUP BY evento_id`,
  [ids],
);
const porEvento = new Map(cuentas.map((c) => [c.evento_id, c.compras]));
for (const e of eventos) e.compras = porEvento.get(e.id) ?? 0;

console.log('2 consultas;', eventos.slice(0, 4).map((e) => `${e.id}: ${e.compras}`).join(', '));
await pool.end();
