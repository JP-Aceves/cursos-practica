import { expect, test } from '../../fixtures.ts';

test.use({ storageState: { cookies: [], origins: [] } });

test('el carrito enseña la taza, y reintenta como lo haría una persona', async ({ page, cliente, catalogo, carrito }) => {
  await page.goto('/producto/27');
  await expect(page.getByText(`Sesión de ${cliente.nombre_usuario}`)).toBeVisible();
  await page.getByRole('button', { name: 'Añadir al carrito' }).click();
  await expect(catalogo.aviso).toHaveText('Producto añadido al carrito.');

  await carrito.abrir();
  await expect(async () => {
    const reintentar = page.getByRole('button', { name: 'Reintentar' });
    if (await reintentar.isVisible()) await reintentar.click();
    await expect(carrito.fila('Taza de cerámica esmaltada')).toHaveCount(1, { timeout: 3000 });
  }).toPass({ timeout: 20_000 });
});
