import { expect, test } from '../../fixtures.ts';

test.use({ storageState: { cookies: [], origins: [] } });

test('el carrito enseña la taza que se añadió', async ({ page, cliente, catalogo, carrito }) => {
  await page.goto('/producto/27');
  await expect(page.getByText(`Sesión de ${cliente.nombre_usuario}`)).toBeVisible();
  await page.getByRole('button', { name: 'Añadir al carrito' }).click();
  await expect(catalogo.aviso).toHaveText('Producto añadido al carrito.');

  await carrito.abrir();
  await expect(carrito.fila('Taza de cerámica esmaltada')).toHaveCount(1);
});
