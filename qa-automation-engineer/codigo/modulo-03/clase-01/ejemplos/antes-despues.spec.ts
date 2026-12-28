import { expect, test } from '@playwright/test';
import { registrarYEntrar } from '../ayudas.ts';

test('las dos formas de llegar al botón Quitar de una fila', async ({ page }) => {
  await registrarYEntrar(page);
  await page.goto('/?q=taza');
  await page.getByRole('button', { name: /^Añadir Taza térmica/ }).click();
  await expect(page.getByRole('status')).toHaveText('Producto añadido al carrito.');
  await page.goto('/carrito');

  const fila = page.getByRole('row').filter({ hasText: 'Taza térmica de acero' });
  const antes = fila.getByRole('button', { name: /^Quitar/ });
  const despues = page.getByRole('button', { name: /^Quitar/ }).within(fila);
  await expect(antes).toHaveCount(1);
  await expect(despues).toHaveCount(1);
  expect(await antes.getAttribute('aria-label')).toBe(await despues.getAttribute('aria-label'));

  const marco = page.getByTitle('Preguntas frecuentes');
  await expect(marco).toHaveCount(0);
});

test('frameLocator y contentFrame llegan al mismo texto', async ({ page }) => {
  await page.goto('/ayuda');
  const a = page.frameLocator('iframe[title="Preguntas frecuentes"]').getByRole('heading', { level: 1 });
  const b = page.getByTitle('Preguntas frecuentes').contentFrame().getByRole('heading', { level: 1 });
  await expect(a).toHaveText('Preguntas frecuentes');
  await expect(b).toHaveText('Preguntas frecuentes');
});
