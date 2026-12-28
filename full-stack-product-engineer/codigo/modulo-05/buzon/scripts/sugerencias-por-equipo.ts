import { count, eq } from 'drizzle-orm';
import { conectar } from '../db/index.ts';
import { sugerencias, teams } from '../db/schema.ts';

const url = process.env.DATABASE_URL;
if (url === undefined) {
  console.error('Falta DATABASE_URL. Uso: node --env-file=.env.local scripts/sugerencias-por-equipo.ts');
  process.exit(1);
}

const { db, cerrar } = conectar(url);

// Un solo JOIN: los equipos sin sugerencias salen con 0 gracias al LEFT JOIN.
const filas = await db
  .select({ equipo: teams.nombre, sugerencias: count(sugerencias.id) })
  .from(teams)
  .leftJoin(sugerencias, eq(sugerencias.teamId, teams.id))
  .groupBy(teams.id, teams.nombre)
  .orderBy(teams.nombre);

console.table(filas);
await cerrar();
