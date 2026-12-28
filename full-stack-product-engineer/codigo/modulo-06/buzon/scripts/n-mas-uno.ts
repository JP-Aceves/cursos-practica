import { count, eq, like, sql } from 'drizzle-orm';
import { conectar } from '../db/index.ts';
import { sugerencias, teams } from '../db/schema.ts';

const url = process.env.DATABASE_URL;
if (url === undefined) {
  console.error('Falta DATABASE_URL. Uso: node --env-file=.env.local scripts/n-mas-uno.ts');
  process.exit(1);
}

const { db, cerrar } = conectar(url);

// pg_stat_statements cuenta, por sentencia, cuántas veces la ejecutó la base.
async function contar(titulo: string, trabajo: () => Promise<unknown>) {
  await db.execute(sql`select pg_stat_statements_reset()`);
  const t0 = performance.now();
  await trabajo();
  const ms = Math.round(performance.now() - t0);
  const filas = await db.execute<{ calls: string; consulta: string }>(sql`
    select calls::text, left(regexp_replace(query, '\\s+', ' ', 'g'), 78) as consulta
    from pg_stat_statements
    where query ilike '%"sugerencias"%' and query not ilike '%pg_stat_statements%'
    order by calls desc`);
  console.log(`\n${titulo} (${ms} ms)`);
  console.table(filas.map((f) => ({ ejecuciones: Number(f.calls), consulta: f.consulta })));
}

const equipos = () => db.select().from(teams).where(like(teams.nombre, 'Equipo __')).orderBy(teams.nombre);

await contar('N+1: una consulta por equipo', async () => {
  for (const equipo of await equipos()) {
    await db.select({ n: count() }).from(sugerencias).where(eq(sugerencias.teamId, equipo.id));
  }
});

await contar('Con un JOIN: una sola consulta', async () => {
  await db
    .select({ equipo: teams.nombre, n: count(sugerencias.id) })
    .from(teams)
    .leftJoin(sugerencias, eq(sugerencias.teamId, teams.id))
    .where(like(teams.nombre, 'Equipo __'))
    .groupBy(teams.id, teams.nombre)
    .orderBy(teams.nombre);
});

await cerrar();
