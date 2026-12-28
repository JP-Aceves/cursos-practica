import { idsDeLineas } from '../ayudas.ts';
import { expect, test as base } from '../../fixtures.ts';

const test = base.extend<{ carritoConZumo: string }>({
  carritoConZumo: async ({ page, cliente }, use) => {
    await page.goto('/producto/20');
    await page.getByRole('button', { name: 'Añadir al carrito' }).click();
    await expect(page.getByRole('status')).toHaveText('Producto añadido al carrito.');
    await use(cliente.nombre_usuario);
    for (const id of await idsDeLineas(page)) await page.request.delete(`/api/v1/carrito/lineas/${id}`);
  },
});

test.use({ storageState: { cookies: [], origins: [] } });

test('el carrito tiene el zumo', async ({ carrito, carritoConZumo }) => {
  await carrito.abrir();
  await expect(carrito.fila('Zumo de naranja 1 L')).toHaveCount(1);
  expect(carritoConZumo).toContain('qa-w');
});

test('confirmar lleva a la página del pedido', async ({ page, carrito, carritoConZumo }) => {
  await carrito.abrir();
  await carrito.confirmar.click();
  await expect(page).toHaveURL(/\/pedidos\/[0-9a-f-]{36}$/);
  expect(carritoConZumo).toContain('qa-w');
});
