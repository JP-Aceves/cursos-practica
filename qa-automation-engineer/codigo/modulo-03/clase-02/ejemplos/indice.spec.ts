import { test } from '../../fixtures.ts';

test('el worker tiene su cuenta', async ({ cuentaDelWorker }, testInfo) => {
  console.log(`worker ${testInfo.parallelIndex}: ${cuentaDelWorker.nombre_usuario.slice(0, 6)}…`);
});
