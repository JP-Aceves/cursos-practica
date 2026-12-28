import { expect, test } from '@playwright/test';

async function visitar(page: import('@playwright/test').Page, ruta: string, nombre: string): Promise<void> {
  const inicio = Date.now();
  await page.goto(ruta);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  console.log(`${nombre} ${inicio} ${Date.now()}`);
}

test('A: el catálogo', async ({ page }) => {
  await visitar(page, '/', 'A');
});

test('B: la ayuda', async ({ page }) => {
  await visitar(page, '/ayuda', 'B');
});

test('C: reinicia los datos y nadie más corre', { lock: '-exclusive-' }, async ({ page, request }) => {
  const inicio = Date.now();
  const reinicio = await request.post('/api/v1/pruebas/reiniciar');
  expect(reinicio.status()).toBe(204);
  await page.goto('/contacto');
  console.log(`C ${inicio} ${Date.now()}`);
});

test('D: el contacto', async ({ page }) => {
  await visitar(page, '/contacto', 'D');
});
