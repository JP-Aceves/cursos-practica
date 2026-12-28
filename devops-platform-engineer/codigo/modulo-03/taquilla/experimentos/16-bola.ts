// El mismo identificador, dos consultas: la del tutorial y la que comprueba el dueño.
import { randomUUID } from 'node:crypto';
import { pool } from '../src/db.ts';
import { hashPassword } from '../src/auth/password.ts';
import { crearUsuario } from '../src/auth/usuarios.ts';

const hash = await hashPassword('una frase larga para entrar');
const ana = await crearUsuario(`ana-${randomUUID().slice(0, 6)}@example.com`, hash);
const beto = await crearUsuario(`beto-${randomUUID().slice(0, 6)}@example.com`, hash);
const { rows } = await pool.query(
  `INSERT INTO compras (usuario_id, evento_id, cantidad, email, total_centimos, clave, huella)
   VALUES ($1, (SELECT min(id) FROM eventos), 2, $2, 5000, $3, 'x') RETURNING id`,
  [ana.id, ana.email, randomUUID()],
);
const id = rows[0].id; // el identificador de la compra de Ana, que Beto ha conseguido

const mala = await pool.query(
  'SELECT id, email FROM compras WHERE id = $1', [id]);
const buena = await pool.query(
  'SELECT id, email FROM compras WHERE id = $1 AND usuario_id = $2',
  [id, beto.id]);
console.log('sin dueño  :', mala.rowCount, 'fila ->', mala.rows[0].email);
console.log('con dueño  :', buena.rowCount, 'filas');
await pool.query('DELETE FROM compras WHERE id = $1', [id]);
await pool.end();
