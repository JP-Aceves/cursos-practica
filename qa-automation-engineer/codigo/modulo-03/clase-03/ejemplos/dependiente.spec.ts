import { expect, test } from '@playwright/test';

test('1: Ana confirma un pedido de una taza', async ({ page }) => {
  await page.goto('/?q=taza');
  await page.getByRole('button', { name: 'Añadir Taza de cerámica esmaltada al carrito' }).click();
  await expect(page.getByRole('status')).toHaveText('Producto añadido al carrito.');
  await page.goto('/carrito');
  await page.getByRole('button', { name: 'Confirmar pedido' }).click();
  await expect(page).toHaveURL(/\/pedidos\/[0-9a-f-]{36}$/);
});

test('2: Ana ve su pedido en la lista', async ({ page }) => {
  await page.goto('/pedidos');
  await expect(page.getByRole('table', { name: 'Tus pedidos' })).toBeVisible();
});
