import { expect, test } from '../../fixtures.ts';

test.use({ storageState: { cookies: [], origins: [] } });

test.beforeEach(async ({ page, entrar, cuentaDelWorker }) => {
  await entrar.abrir();
  await entrar.entrar(cuentaDelWorker.correo, cuentaDelWorker.contrasena);
  await expect(page).toHaveURL('/');
  await page.goto('/producto/20');
  await page.getByRole('button', { name: 'Añadir al carrito' }).click();
  await expect(page.getByRole('status')).toHaveText('Producto añadido al carrito.');
});

test('el carrito tiene el zumo', async ({ carrito }) => {
  await carrito.abrir();
  await expect(carrito.fila('Zumo de naranja 1 L')).toHaveCount(1);
});

test('confirmar lleva a la página del pedido', async ({ page, carrito }) => {
  await carrito.abrir();
  await carrito.confirmar.click();
  await expect(page).toHaveURL(/\/pedidos\/[0-9a-f-]{36}$/);
});
