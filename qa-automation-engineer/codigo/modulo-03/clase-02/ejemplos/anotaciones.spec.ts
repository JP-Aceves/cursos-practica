import { expect, test } from '@playwright/test';

test('uno normal', () => {});

test('uno saltado', () => {
  test.skip(true, 'no aplica a este navegador');
});

test('uno pendiente de arreglar', () => {
  test.fixme('falla por un cambio de la interfaz');
});

test('uno marcado como defecto conocido', () => {
  test.fail('DEF-999: ejemplo');
  expect(1).toBe(2);
});

test('uno lento', () => {
  test.slow();
  console.log('tiempo máximo:', test.info().timeout);
});

for (const texto of ['taza', 'jamón']) {
  test(`buscar «${texto}» devuelve algo`, async ({ page }) => {
    await page.goto(`/?q=${texto}`);
    await expect(page.locator('#recuento')).not.toHaveText('0 productos');
  });
}
