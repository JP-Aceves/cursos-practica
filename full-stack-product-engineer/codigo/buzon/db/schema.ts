import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

// Solo las columnas que usa el código de servidor. La fuente de verdad del esquema son
// las migraciones de supabase/migrations: este fichero describe, no crea.
export const teams = pgTable('teams', {
  id: uuid('id').primaryKey().defaultRandom(),
  nombre: text('nombre').notNull(),
});

export const sugerencias = pgTable('sugerencias', {
  id: uuid('id').primaryKey().defaultRandom(),
  teamId: uuid('team_id')
    .notNull()
    .references(() => teams.id),
  titulo: text('titulo').notNull(),
  estado: text('estado').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
