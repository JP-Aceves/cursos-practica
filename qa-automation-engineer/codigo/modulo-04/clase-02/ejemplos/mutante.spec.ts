import * as z from 'zod';
import { Producto } from '../../esquemas/colmado.ts';
import { expect, test } from '@playwright/test';

const Laxo = z.object(Producto.shape);

test('un producto mutado frente a z.object y z.strictObject', async ({ request }) => {
  const real: unknown = await (await request.get('productos/1')).json();
  const mutado = { ...Object(real), stock: '60', categoria: undefined, margen_centimos: 120 };

  console.log('z.object      :', Laxo.safeParse(mutado).success);
  const estricto = Producto.safeParse(mutado);
  console.log('z.strictObject:', estricto.success);
  if (!estricto.success) console.log(z.prettifyError(estricto.error));

  const soloDeMas = Producto.safeParse({ ...Object(real), margen_centimos: 120 });
  console.log('solo el campo de más, z.object      :', Laxo.safeParse({ ...Object(real), margen_centimos: 120 }).success);
  console.log('solo el campo de más, z.strictObject:', soloDeMas.success);
  expect(true).toBe(true);
});

test('fechas con zona: datetime sin y con offset', () => {
  const fecha = '2026-11-22T20:05:00+02:00';
  console.log('z.iso.datetime()                  :', z.iso.datetime().safeParse(fecha).success);
  console.log('z.iso.datetime({ offset: true })  :', z.iso.datetime({ offset: true }).safeParse(fecha).success);
  console.log('nullable acepta null              :', z.string().nullable().safeParse(null).success);
  console.log('optional acepta null              :', z.string().optional().safeParse(null).success);
  console.log('optional acepta undefined         :', z.string().optional().safeParse(undefined).success);
  console.log('coerce.string() de null           :', JSON.stringify(z.coerce.string().safeParse(null)));
  expect(true).toBe(true);
});
