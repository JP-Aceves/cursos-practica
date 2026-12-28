import assert from 'node:assert/strict';
import { test } from 'node:test';
import { conReintento } from '../src/reintento.ts';

const falla = (code: string) => Object.assign(new Error('simulado'), { code });

test('reintenta un 40001 dos veces y confirma a la tercera', async () => {
  let llamadas = 0;
  const resultado = await conReintento(async () => {
    llamadas++;
    if (llamadas < 3) throw falla('40001');
    return 'confirmada';
  });
  assert.equal(resultado, 'confirmada');
  assert.equal(llamadas, 3);
});

test('un 23505 no se reintenta', async () => {
  let llamadas = 0;
  await assert.rejects(
    conReintento(async () => {
      llamadas++;
      throw falla('23505');
    }),
    { code: '23505' },
  );
  assert.equal(llamadas, 1);
});

test('se rinde al llegar al máximo de intentos', async () => {
  let llamadas = 0;
  await assert.rejects(
    conReintento(async () => {
      llamadas++;
      throw falla('40P01');
    }, 3),
    { code: '40P01' },
  );
  assert.equal(llamadas, 3);
});
