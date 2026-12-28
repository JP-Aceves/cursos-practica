import { expect, test } from '../../fixtures.ts';

test.use({ storageState: { cookies: [], origins: [] } });

test('los selectores de la suite heredada existen en Colmado', async ({ page, cliente, catalogo }) => {
  await expect(page.getByText(`Sesión de ${cliente.nombre_usuario}`)).toBeVisible();
  expect(await page.locator('.sesion').count()).toBe(1);
  await page.goto('/?q=taza');
  expect(await page.locator('ul.catalogo li').count()).toBe(2);
  expect(await page.locator('xpath=//article[1]//button').count()).toBe(2); // cada li tiene su article: article[1] no es el primero de la página
  expect(await page.locator('xpath=(//article//a)[2]').textContent()).toBe('Taza térmica de acero');
  await page.locator('xpath=//article[1]//button').first().click();
  await expect(catalogo.aviso).toHaveText('Producto añadido al carrito.');
  await page.goto('/carrito');
  expect(await page.locator('#subtotal').textContent()).toBe('8,90 €');
  expect(await page.locator("xpath=//button[text()='Confirmar pedido']").count()).toBe(1);
  await page.locator("xpath=//button[text()='Confirmar pedido']").click();
  await expect(page.locator('#estado-pedido')).toHaveText('creado');
  await page.goto('/producto/28');
  expect(await page.locator('p.precio').textContent()).toBe('14,90 €');
  await page.context().clearCookies();
  await page.goto('/entrar');
  expect(await page.locator('#correo').count()).toBe(1);
  expect(await page.locator('#contrasena').count()).toBe(1);
  expect(await page.locator('button[type=submit]').count()).toBe(1);
});
