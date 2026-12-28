// Los campos de un error de PostgreSQL que sirven para traducirlo: code, constraint y table.
import { pool } from '../src/db.ts';

async function probar(texto: string, valores: unknown[]) {
  try {
    await pool.query(texto, valores);
  } catch (err) {
    const { code, constraint, table } = err as { code: string; constraint?: string; table?: string };
    console.log(code, (table ?? '').padEnd(8), constraint);
  }
}

await pool.query(
  `INSERT INTO compras (evento_id, cantidad, email, total_centimos, clave, huella)
   VALUES (1, 1, 'a@example.com', 0, 'clave-unica-1', 'h')`,
);
const insertar = `INSERT INTO compras (evento_id, cantidad, email, total_centimos, clave, huella)
                  VALUES ($1, 1, 'a@example.com', 0, $2, 'h')`;
await probar(insertar, [1, 'clave-unica-1']); // clave repetida
await probar(insertar, [999, 'clave-unica-2']); // evento que no existe
await probar('UPDATE eventos SET vendidas = aforo + 1 WHERE id = 1', []); // más vendidas que aforo
await probar('UPDATE eventos SET aforo = 0 WHERE id = 1', []); // aforo fuera de rango
await probar('DELETE FROM eventos WHERE id = 1', []); // evento con compras

await pool.query("DELETE FROM compras WHERE clave = 'clave-unica-1'");
await pool.end();
