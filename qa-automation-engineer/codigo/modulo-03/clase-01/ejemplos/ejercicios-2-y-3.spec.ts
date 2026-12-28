import { expect, test } from '@playwright/test';
import { registrarYEntrar } from '../ayudas.ts';

test('20 unidades se añaden y 21 se rechazan', async ({ page }) => {
  await registrarYEntrar(page);
  await page.goto('/producto/15');
  await page.getByLabel('Cantidad').fill('20');
  await page.getByRole('button', { name: 'Añadir al carrito' }).click();
  await expect(page.getByRole('status')).toHaveText('Producto añadido al carrito.');
  await page.getByLabel('Cantidad').fill('21');
  await page.getByRole('button', { name: 'Añadir al carrito' }).click();
  await expect(page.getByRole('status')).toHaveText('Revisa los campos indicados.');
});

test('ayuda sin selector de iframe', async ({ page }) => {
  await page.goto('/ayuda');
  await page.frameLocator().getByText('¿Puedo cancelar un pedido?').click();
  await expect(page.frameLocator().getByText(/creado o pagado/)).toBeVisible();
});
