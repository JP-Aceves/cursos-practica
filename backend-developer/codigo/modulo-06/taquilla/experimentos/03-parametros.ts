// El mismo dato hostil, pegado al texto del SQL y como parámetro.
import { pool } from '../src/db.ts';

const ciudad = "x' OR '1'='1";

const mal = await pool.query(`SELECT count(*) FROM eventos WHERE ciudad = '${ciudad}'`);
console.log('pegado al texto:', mal.rows[0].count, 'filas');

const bien = await pool.query('SELECT count(*) FROM eventos WHERE ciudad = $1', [ciudad]);
console.log('como parámetro: ', bien.rows[0].count, 'filas');

// Un parámetro sustituye valores, no nombres de columnas.
try {
  await pool.query('SELECT count(*) FROM eventos ORDER BY $1', ['fecha']);
  console.log('ORDER BY $1 no falla, pero ordena por el texto «fecha», no por la columna');
} catch (err) {
  console.log('ORDER BY $1:', (err as Error).message);
}
await pool.end();
