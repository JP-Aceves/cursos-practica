// Crea (o confirma) el administrador desde el entorno: la contraseña no se escribe en ningún fichero del repositorio.
import { hashPassword } from '../src/auth/password.ts';
import { validarContrasena } from '../src/auth/politica.ts';
import { pool } from '../src/db.ts';

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const clave = process.env.ADMIN_PASSWORD;
if (!email || !clave) {
  console.error('Faltan ADMIN_EMAIL y ADMIN_PASSWORD en el entorno');
  process.exit(1);
}
const r = validarContrasena(clave);
if (!r.valida) {
  console.error(`ADMIN_PASSWORD no cumple la política: ${r.motivo}`);
  process.exit(1);
}
const { rows } = await pool.query(
  `INSERT INTO usuarios (email, password_hash, rol) VALUES ($1, $2, 'admin')
   ON CONFLICT (email) DO UPDATE SET rol = 'admin', password_hash = EXCLUDED.password_hash
   RETURNING id`,
  [email, await hashPassword(clave)],
);
// Si alguien registró antes ese correo, su contraseña y sus sesiones dejan de valer.
await pool.query('DELETE FROM sesiones WHERE usuario_id = $1', [rows[0].id]);
console.log(JSON.stringify({ msg: 'administrador listo', id: rows[0].id }));
await pool.end();
