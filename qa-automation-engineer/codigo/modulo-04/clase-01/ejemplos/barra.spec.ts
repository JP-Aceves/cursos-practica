import { test } from '@playwright/test';

test('con barra inicial', async ({ request }) => {
  const respuesta = await request.get('/productos');
  console.log('con barra:', respuesta.url(), respuesta.status());
});

test('sin barra inicial', async ({ request }) => {
  const respuesta = await request.get('productos');
  console.log('sin barra:', respuesta.url(), respuesta.status());
});
