import { expect, test } from '@playwright/test';

test('falso verde: un producto que no existe', async ({ request }) => {
  const respuesta = await request.get('productos/999999');
  console.log('código recibido:', respuesta.status());
});

test('arreglado: el estado se comprueba siempre', async ({ request }) => {
  const respuesta = await request.get('productos/999999');
  expect(respuesta.status()).toBe(404);
});

test('falla con failOnStatusCode', async ({ request }) => {
  await request.get('productos/999999', { failOnStatusCode: true });
});
