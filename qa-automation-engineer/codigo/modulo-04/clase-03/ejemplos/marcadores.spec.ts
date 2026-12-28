import { conBase } from '../../src/base.ts';
import { expect, test } from './fixtures.ts';

test('un nombre con apóstrofo: pegado rompe la consulta, con marcador no', async ({ admin }) => {
  const nombre = "Pan d'obrador";
  const creado = await admin.post('productos', { data: { nombre, precio_centimos: 120, stock: 1, categoria: 'qa' } });
  expect(creado.status()).toBe(201);

  const pegada = conBase((bd) => bd.query(`SELECT id FROM productos WHERE nombre = '${nombre}'`));
  await expect(pegada).rejects.toThrow(/syntax error/);
  console.log('pegado   :', await pegada.catch((e: Error) => e.message));

  const conMarcador = await conBase((bd) => bd.query('SELECT id, activo FROM productos WHERE nombre = $1', [nombre]));
  console.log('marcador :', JSON.stringify(conMarcador.rows));
  await admin.delete(`productos/${String(conMarcador.rows[0]?.id)}`);
});
