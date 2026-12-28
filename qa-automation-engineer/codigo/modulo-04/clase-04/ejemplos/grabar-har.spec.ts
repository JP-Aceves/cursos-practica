import { expect, test } from '../../fixtures.ts';

// Se ejecuta una vez, a mano, para grabar. No forma parte de la suite.
test.use({ storageState: { cookies: [], origins: [] } });

test('grabar el carrito con una taza', async ({ page, cliente, carrito }) => {
  await expect(page.getByText(`Sesión de ${cliente.nombre_usuario}`)).toBeVisible();
  await page.request.post('/api/v1/carrito/lineas', { data: { producto_id: 27, cantidad: 1 } });
  await page.routeFromHAR('tests/e2e/har/carrito-con-taza.har', { url: '**/api/v1/carrito', update: true });

  await carrito.abrir();

  await expect(carrito.subtotal).toHaveText('8,90 €');
});
