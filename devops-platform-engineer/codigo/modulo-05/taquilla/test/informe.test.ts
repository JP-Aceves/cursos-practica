import { randomUUID } from 'node:crypto';
import { expect, it } from 'vitest';
import { comprarEntradas } from '../src/compra.ts';
import { pool } from '../src/db.ts';
import { informeDiario } from '../src/trabajos/informe.ts';
import { sembrarEvento, usuarioNuevo } from '../soporte/ayuda.ts';

it('cuenta las compras y las entradas de las últimas 24 horas, no las anteriores', async () => {
  const u = await usuarioNuevo();
  const e = await sembrarEvento({ aforo: 50 });
  await comprarEntradas({ eventoId: e.id, cantidad: 2 }, randomUUID(), u);
  const vieja = await comprarEntradas({ eventoId: e.id, cantidad: 5 }, randomUUID(), u);
  await pool.query("UPDATE compras SET creada_en = now() - interval '25 hours' WHERE id = $1", [vieja.compra.id]);
  expect(await informeDiario()).toEqual({ compras: 1, entradas: 2 });
});

it('sin compras devuelve ceros', async () => {
  expect(await informeDiario()).toEqual({ compras: 0, entradas: 0 });
});
