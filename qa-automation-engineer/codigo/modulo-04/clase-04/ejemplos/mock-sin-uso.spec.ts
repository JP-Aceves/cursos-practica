import { expect, test } from '../../fixtures.ts';

test.use({ storageState: { cookies: [], origins: [] } });

test('un mock con la ruta mal escrita aprueba sin que nadie lo pida', async ({ page, cliente, carrito }) => {
  await expect(page.getByText(`Sesión de ${cliente.nombre_usuario}`)).toBeVisible();
  let llamadas = 0;
  await page.route('**/api/v1/carritos', async (route) => {
    llamadas++;
    await route.fulfill({ json: { lineas: [], subtotal_centimos: 0 } });
  });

  await carrito.abrir();

  await expect(carrito.vacio).toBeVisible();
  console.log('peticiones atendidas por el mock:', llamadas);
  expect(llamadas).toBe(1);
});
