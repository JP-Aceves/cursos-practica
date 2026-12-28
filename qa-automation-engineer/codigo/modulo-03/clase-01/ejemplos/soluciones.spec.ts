import { expect, test } from '@playwright/test';
import { registrarYEntrar } from '../ayudas.ts';

test('buscar «ibérico» enseña dos productos', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Buscar productos').fill('ibérico');
  await page.getByRole('button', { name: 'Buscar' }).click();
  await expect(page.locator('#recuento')).toHaveText('2 productos');
});

test('el aceite está en el catálogo', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 2, name: 'Aceite de oliva virgen extra 1 L' })).toBeVisible();
});

test('el zumo cuesta 2,49 €', async ({ page }) => {
  await page.goto('/');
  const zumo = page.getByRole('article').filter({ hasText: 'Zumo de naranja 1 L' });
  await expect(zumo).toContainText('2,49 €');
});

test('añadir tres cafés suma 13,77 €', async ({ page }) => {
  await registrarYEntrar(page);
  await page.goto('/producto/18');
  await page.getByLabel('Cantidad').fill('3');
  await page.getByRole('button', { name: 'Añadir al carrito' }).click();
  await expect(page.getByRole('status')).toHaveText('Producto añadido al carrito.');
  await page.goto('/carrito');
  await expect(page.locator('#subtotal')).toHaveText('13,77 €');
});

test('enviar el contacto avisa', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.goto('/contacto');
  await page.getByLabel('Nombre').fill('Luis');
  await page.getByLabel('Correo electrónico').fill('luis@colmado.test');
  await page.getByLabel('Mensaje').fill('Busco el turrón de Jijona.');
  await page.getByLabel('Adjunto (opcional)').setInputFiles({ name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('a') });
  await page.getByLabel('Nombre').press('Enter');
  await expect(page.getByRole('status')).toHaveText('Mensaje enviado. Gracias por escribirnos.');
});
