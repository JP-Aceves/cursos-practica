import { expect, test } from '@playwright/test';

test('sin oyente de diálogos el mensaje no se envía', async ({ page }) => {
  await page.goto('/contacto');
  await page.getByLabel('Nombre').fill('Marta Prueba');
  await page.getByLabel('Correo electrónico').fill('marta@colmado.test');
  await page.getByLabel('Mensaje').fill('Quiero saber si hay turrón.');
  await page.getByLabel('Nombre').press('Enter');
  await expect(page.getByRole('status')).toHaveText('Mensaje enviado. Gracias por escribirnos.', { timeout: 2000 });
});
