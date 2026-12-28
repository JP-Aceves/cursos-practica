import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { comprarEntradas } from '../src/compra.ts';
import { pool } from '../src/db.ts';
import { ErrorHttp } from '../src/errores.ts';
import { sembrarEvento, usuarioNuevo } from '../soporte/ayuda.ts';

let ana: { id: string; email: string };
let eventoId: number;

// El estado de cada test se monta aquí: el TRUNCATE de soporte/entorno.ts lo vacía todo antes
beforeEach(async () => {
  ana = await usuarioNuevo();
  eventoId = (await sembrarEvento({ nombre: 'Aforo diez', aforo: 10 })).id;
});

const vendidas = async (id: number) =>
  (await pool.query('SELECT vendidas FROM eventos WHERE id = $1', [id])).rows[0].vendidas;

describe('comprarEntradas', () => {
  it('50 compras a la vez contra un aforo de 10 venden exactamente 10', async () => {
    const resultados = await Promise.allSettled(
      Array.from({ length: 50 }, (_, i) =>
        comprarEntradas({ eventoId, cantidad: 1, email: `c${i}@example.com` }, randomUUID(), ana),
      ),
    );
    expect(resultados.filter((r) => r.status === 'fulfilled')).toHaveLength(10);
    expect(await vendidas(eventoId)).toBe(10);
    const { rows } = await pool.query('SELECT sum(cantidad)::int AS total FROM compras WHERE evento_id = $1', [eventoId]);
    expect(rows[0].total).toBe(10);
  });

  it('repetir la misma clave devuelve la misma compra; con otro cuerpo, 422', async () => {
    const clave = randomUUID();
    const datos = { eventoId, cantidad: 2, email: 'ana@example.com' };
    const primera = await comprarEntradas(datos, clave, ana);
    const segunda = await comprarEntradas(datos, clave, ana);
    expect(segunda.repetida).toBe(true);
    expect(segunda.compra.id).toBe(primera.compra.id);
    await expect(comprarEntradas({ ...datos, cantidad: 3 }, clave, ana)).rejects.toSatisfy(
      (err) => err instanceof ErrorHttp && err.status === 422,
    );
    expect(await vendidas(eventoId)).toBe(2);
  });

  it('dos peticiones a la vez con la misma clave crean una sola compra', async () => {
    const clave = randomUUID();
    const datos = { eventoId, cantidad: 1, email: 'luis@example.com' };
    const [a, b] = await Promise.all([comprarEntradas(datos, clave, ana), comprarEntradas(datos, clave, ana)]);
    expect(a.compra.id).toBe(b.compra.id);
    expect([a.repetida, b.repetida].toSorted()).toEqual([false, true]);
    expect(await vendidas(eventoId)).toBe(1);
  });

  it('no vende entradas de un evento cancelado', async () => {
    const cancelado = await sembrarEvento({ estado: 'cancelado' });
    const pedido = { eventoId: cancelado.id, cantidad: 1 };
    await expect(comprarEntradas(pedido, randomUUID(), ana)).rejects.toMatchObject({
      status: 409,
      tipo: 'evento-cancelado',
    });
    expect(await vendidas(cancelado.id)).toBe(0);
  });

  it('el total son céntimos enteros: cantidad por precio', async () => {
    const { compra } = await comprarEntradas({ eventoId, cantidad: 3 }, randomUUID(), ana);
    expect(compra.totalCentimos).toBe(3_000);
  });
});
