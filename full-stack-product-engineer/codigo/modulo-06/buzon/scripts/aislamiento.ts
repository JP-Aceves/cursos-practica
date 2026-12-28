import { eq, sql } from 'drizzle-orm';
import { pgTable, boolean, text } from 'drizzle-orm/pg-core';
import { conectar } from '../db/index.ts';
import { conReintento } from '../lib/con-reintento.ts';

const url = process.env.DATABASE_URL;
if (url === undefined) {
  console.error('Falta DATABASE_URL. Uso: node --env-file=.env.local scripts/aislamiento.ts');
  process.exit(1);
}

// Tabla de práctica, solo para este script: quién atiende el buzón esta semana.
const guardias = pgTable('guardias', { persona: text('persona').primaryKey(), activa: boolean('activa').notNull() });
const { db, cerrar } = conectar(url);

await db.execute(sql`create table public.guardias (persona text primary key, activa boolean not null)`);
await db.insert(guardias).values([{ persona: 'Ana', activa: true }, { persona: 'Carla', activa: true }]);

// Regla: siempre debe quedar alguien de guardia. Cada transacción comprueba y luego se retira.
async function retirarse(persona: string, pausaMs: number) {
  return db.transaction(
    async (tx) => {
      const activas = await tx.select().from(guardias).where(eq(guardias.activa, true));
      if (activas.length < 2) return `${persona}: se queda, no hay nadie más`;
      await new Promise((r) => setTimeout(r, pausaMs)); // las dos transacciones se solapan
      await tx.update(guardias).set({ activa: false }).where(eq(guardias.persona, persona));
      return `${persona}: se retira`;
    },
    { isolationLevel: 'serializable' },
  );
}

const intentos: string[] = [];
const resultados = await Promise.allSettled([
  retirarse('Ana', 200),
  retirarse('Carla', 200),
]);
for (const r of resultados) {
  // Drizzle envuelve el error de la base: el código 40001 está en `cause`.
  intentos.push(r.status === 'fulfilled' ? r.value : `fallo ${(r.reason as { cause: { code: string } }).cause.code}`);
}
console.log('Sin reintento:', intentos);
console.log('Quedan activas:', (await db.select().from(guardias).where(eq(guardias.activa, true))).map((g) => g.persona));

// Se repone la regla y se repite con conReintento: la segunda transacción vuelve a leer.
await db.update(guardias).set({ activa: true });
const con = await Promise.allSettled([
  conReintento(() => retirarse('Ana', 200)),
  conReintento(() => retirarse('Carla', 200)),
]);
console.log('Con reintento:', con.map((r) => (r.status === 'fulfilled' ? r.value : String(r.reason))));
console.log('Quedan activas:', (await db.select().from(guardias).where(eq(guardias.activa, true))).map((g) => g.persona));

await db.execute(sql`drop table public.guardias`);
await cerrar();
