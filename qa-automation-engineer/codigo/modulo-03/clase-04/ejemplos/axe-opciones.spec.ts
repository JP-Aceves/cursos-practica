import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '../../fixtures.ts';

test.use({ storageState: { cookies: [], origins: [] } });

test('con disableRules el test pasa', async ({ page }) => {
  await page.goto('/contacto');
  const { violations } = await new AxeBuilder({ page }).disableRules(['button-name']).analyze();
  expect(violations).toEqual([]);
});

test('con exclude el test pasa', async ({ page }) => {
  await page.goto('/contacto');
  const { violations } = await new AxeBuilder({ page }).exclude('button.icono').analyze();
  expect(violations).toEqual([]);
});
