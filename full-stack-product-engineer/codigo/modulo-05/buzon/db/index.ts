import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema.ts';

// `prepare: false`: el pooler de Supabase en modo transacción no admite sentencias preparadas.
// Esta conexión entra como un rol de la base, sin el JWT de nadie: RLS no decide nada aquí.
export function conectar(url: string) {
  const cliente = postgres(url, { prepare: false });
  return { db: drizzle(cliente, { schema }), cerrar: () => cliente.end() };
}
