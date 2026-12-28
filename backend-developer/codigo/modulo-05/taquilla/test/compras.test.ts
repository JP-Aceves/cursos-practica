// Necesita una base con las migraciones aplicadas: DATABASE_URL en el entorno.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { comprarEntradas } from '../src/compra.ts';
import { pool } from '../src/db.ts';
import { crearEvento } from '../src/almacen.ts';
import { ErrorHttp } from '../src/errores.ts';
import { usuarioNuevo } from '../soporte/ayuda.ts';

const hayBase = Boolean(process.env.DATABASE_URL);
let eventoId = 0;
let ana: { id: string; email: string };

before(async () => {
  if (!hayBase) return;
  ana = await usuarioNuevo();
  const e = await crearEvento({
    nombre: 'Aforo diez', lugar: 'Sala', ciudad: 'Sevilla', fecha: '2027-03-01T20:00:00Z',
    aforo: 10, precioCentimos: 1000, estado: 'publicado', detalles: {},
  });
  eventoId = e.id;
});

after(async () => {
  await pool.end();
});

test('50 compras a la vez contra un aforo de 10 venden exactamente 10', { skip: !hayBase }, async () => {
  const resultados = await Promise.allSettled(
    Array.from({ length: 50 }, (_, i) =>
      comprarEntradas({ eventoId, cantidad: 1, email: `c${i}@example.com` }, randomUUID(), ana),
    ),
  );
  const vendidas = resultados.filter((r) => r.status === 'fulfilled').length;
  const { rows } = await pool.query('SELECT vendidas FROM eventos WHERE id = $1', [eventoId]);
  assert.equal(vendidas, 10);
  assert.equal(rows[0].vendidas, 10);
  const { rows: compras } = await pool.query('SELECT sum(cantidad)::int AS total FROM compras WHERE evento_id = $1', [eventoId]);
  assert.equal(compras[0].total, 10);
});

test('repetir la misma clave devuelve la misma compra; con otro cuerpo, 422', { skip: !hayBase }, async () => {
  const e = await crearEvento({
    nombre: 'Otro', lugar: 'Sala', ciudad: 'Madrid', fecha: '2027-03-02T20:00:00Z',
    aforo: 5, precioCentimos: 500, estado: 'publicado', detalles: {},
  });
  const clave = randomUUID();
  const datos = { eventoId: e.id, cantidad: 2, email: 'ana@example.com' };
  const primera = await comprarEntradas(datos, clave, ana);
  const segunda = await comprarEntradas(datos, clave, ana);
  assert.equal(segunda.repetida, true);
  assert.equal(segunda.compra.id, primera.compra.id);
  await assert.rejects(comprarEntradas({ ...datos, cantidad: 3 }, clave, ana), (err) => err instanceof ErrorHttp && err.status === 422);
  const { rows } = await pool.query('SELECT vendidas FROM eventos WHERE id = $1', [e.id]);
  assert.equal(rows[0].vendidas, 2);
});

test('dos peticiones a la vez con la misma clave crean una sola compra', { skip: !hayBase }, async () => {
  const e = await crearEvento({
    nombre: 'Misma clave', lugar: 'Sala', ciudad: 'Bilbao', fecha: '2027-03-03T20:00:00Z',
    aforo: 5, precioCentimos: 500, estado: 'publicado', detalles: {},
  });
  const clave = randomUUID();
  const datos = { eventoId: e.id, cantidad: 1, email: 'luis@example.com' };
  const [a, b] = await Promise.all([comprarEntradas(datos, clave, ana), comprarEntradas(datos, clave, ana)]);
  assert.equal(a.compra.id, b.compra.id);
  assert.deepEqual([a.repetida, b.repetida].toSorted(), [false, true]);
  const { rows } = await pool.query('SELECT vendidas FROM eventos WHERE id = $1', [e.id]);
  assert.equal(rows[0].vendidas, 1);
});
