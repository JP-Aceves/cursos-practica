// Una transacción lee dos veces; entre las dos lecturas otra confirma un cambio.
import { pool } from '../src/db.ts';
import { enTransaccion } from '../src/transaccion.ts';
import type { Nivel } from '../src/transaccion.ts';

async function probar(nivel: Nivel) {
  await pool.query('UPDATE eventos SET vendidas = 0 WHERE id = 1');
  const lecturas = await enTransaccion(async (c) => {
    const primera = await c.query('SELECT vendidas FROM eventos WHERE id = 1');
    await pool.query('UPDATE eventos SET vendidas = 5 WHERE id = 1'); // otra transacción, ya confirmada
    const segunda = await c.query('SELECT vendidas FROM eventos WHERE id = 1');
    return [primera.rows[0].vendidas, segunda.rows[0].vendidas];
  }, nivel);
  console.log(nivel.padEnd(16), 'primera lectura', lecturas[0], '- segunda lectura', lecturas[1]);
}

await probar('READ COMMITTED');
await probar('REPEATABLE READ');
await pool.query('UPDATE eventos SET vendidas = 0 WHERE id = 1');
await pool.end();
