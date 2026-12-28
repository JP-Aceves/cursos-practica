import { expect, test } from '@playwright/test';
import { registrarYEntrar } from '../ayudas.ts';

test('buscar «ibérico» enseña dos productos', async ({ page }) => {
  await page.goto('/');
  await page.fill('#q', 'ibérico');
  await page.click('button[type=submit]');
  await page.waitForTimeout(2000);
  expect(await page.locator('#recuento').textContent()).toBe('2 productos');
});

test('el primer producto del catálogo es el aceite', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('article h2').first()).toHaveText('Aceite de oliva virgen extra 1 L');
});

test('el zumo cuesta 2,49 €', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.catalogo li:nth-child(20) .precio')).toHaveText('2,49 €');
});

test('añadir tres cafés suma 13,77 €', async ({ page }) => {
  await registrarYEntrar(page);
  await page.goto('/producto/18');
  await page.fill('#cantidad', '3');
  await page.click('[data-anadir="18"]');
  await page.waitForTimeout(1500);
  await page.goto('/carrito');
  await page.waitForTimeout(1500);
  expect(await page.locator('#subtotal').textContent()).toBe('13,77 €');
});

test('enviar el contacto avisa', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.goto('/contacto');
  await page.fill('#nombre', 'Luis');
  await page.fill('#correo', 'luis@colmado.test');
  await page.fill('#mensaje', 'Busco el turrón de Jijona.');
  await page.setInputFiles('#adjunto', { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('a') });
  await page.click('button.icono');
  await page.waitForTimeout(1000);
  expect(await page.locator('#aviso').textContent()).toBe('Mensaje enviado. Gracias por escribirnos.');
});
