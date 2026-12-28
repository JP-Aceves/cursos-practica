import type { Page } from '@playwright/test';
import { expect, test } from '../../fixtures.ts';

async function comprar(page: Page, busqueda: string, producto: string, subtotal: string, nombre: string, inicio: number): Promise<void> {
  await page.goto(`/?q=${busqueda}`);
  await page.getByRole('button', { name: `Añadir ${producto} al carrito` }).click();
  await expect(page.getByRole('status')).toHaveText('Producto añadido al carrito.');
  await page.goto('/carrito');
  await expect(page.locator('#subtotal')).toHaveText(subtotal);
  await page.getByRole('button', { name: `Quitar ${producto}` }).click();
  await expect(page.getByText('Tu carrito está vacío.')).toBeVisible();
  console.log(`${nombre} ${inicio} ${Date.now()}`);
}

test('A: una taza suma 8,90 €', { lock: 'carrito-de-ana' }, async ({ page }) => {
  const inicio = Date.now();
  await comprar(page, 'taza', 'Taza de cerámica esmaltada', '8,90 €', 'A', inicio);
});

test('B: un jamón suma 15,90 €', { lock: 'carrito-de-ana' }, async ({ page }) => {
  const inicio = Date.now();
  await comprar(page, 'jam%C3%B3n', 'Jamón ibérico, sobre de 100 g', '15,90 €', 'B', inicio);
});
