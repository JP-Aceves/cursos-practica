// Dos workers piden «el siguiente aviso pendiente» a la vez, sin bloqueo y con SKIP LOCKED.
import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 4 });

async function worker(nombre: string, bloqueo: string) {
  const c = await pool.connect();
  const inicio = performance.now();
  try {
    await c.query('BEGIN');
    const { rows } = await c.query(`SELECT id FROM avisos WHERE NOT enviado ORDER BY id LIMIT 1 ${bloqueo}`);
    const id = rows[0]?.id;
    await new Promise((r) => setTimeout(r, 300)); // «enviar el correo»
    if (id) await c.query('UPDATE avisos SET enviado = true WHERE id = $1', [id]);
    await c.query('COMMIT');
    console.log(`${nombre} cogió el aviso ${id ?? 'ninguno'} a los ${Math.round(performance.now() - inicio)} ms`);
  } finally {
    c.release();
  }
}

for (const bloqueo of ['FOR UPDATE', 'FOR UPDATE SKIP LOCKED']) {
  await pool.query('DROP TABLE IF EXISTS avisos');
  await pool.query('CREATE TABLE avisos (id integer PRIMARY KEY, enviado boolean NOT NULL DEFAULT false)');
  await pool.query('INSERT INTO avisos (id) SELECT generate_series(1, 4)');
  console.log(bloqueo);
  await Promise.all([worker('A', bloqueo), worker('B', bloqueo)]);
}
await pool.query('DROP TABLE avisos');
await pool.end();
