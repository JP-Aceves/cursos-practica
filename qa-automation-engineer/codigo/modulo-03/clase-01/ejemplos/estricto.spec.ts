import { test } from '@playwright/test';

test('un localizador que encaja con muchos elementos', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Añadir' }).click({ timeout: 2000 });
});
