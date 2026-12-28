import { pool } from '../db.ts';

export type Rol = 'usuario' | 'admin';
export type Usuario = { id: string; email: string; rol: Rol; passwordHash: string };

const COLUMNAS = 'id, email, rol, password_hash AS "passwordHash"';

export async function crearUsuario(email: string, passwordHash: string, rol: Rol = 'usuario'): Promise<Omit<Usuario, 'passwordHash'>> {
  const { rows } = await pool.query(
    'INSERT INTO usuarios (email, password_hash, rol) VALUES ($1, $2, $3) RETURNING id, email, rol',
    [email, passwordHash, rol],
  );
  return rows[0];
}

export async function buscarPorEmail(email: string): Promise<Usuario | undefined> {
  const { rows } = await pool.query<Usuario>(`SELECT ${COLUMNAS} FROM usuarios WHERE email = $1`, [email]);
  return rows[0];
}

export async function buscarPorId(id: string): Promise<Usuario | undefined> {
  const { rows } = await pool.query<Usuario>(`SELECT ${COLUMNAS} FROM usuarios WHERE id = $1`, [id]);
  return rows[0];
}

export async function cambiarHash(id: string, passwordHash: string): Promise<void> {
  await pool.query('UPDATE usuarios SET password_hash = $2 WHERE id = $1', [id, passwordHash]);
}
