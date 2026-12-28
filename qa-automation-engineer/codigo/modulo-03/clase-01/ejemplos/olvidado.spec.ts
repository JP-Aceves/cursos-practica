import { expect, test } from '@playwright/test';

test('buscar «taza» enseña dos productos', async ({ page }) => {
  await page.goto('/?q=taza');
  expect(page.locator('#recuento')).toHaveText('2 productos');
});
