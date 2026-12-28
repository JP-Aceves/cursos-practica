import { expect, test } from '../../fixtures.ts';

test.use({ storageState: { cookies: [], origins: [] } });

async function pedidoDeCincuentaEuros(page: import('@playwright/test').Page): Promise<void> {
  await page.goto('/?q=caja');
  await page.getByRole('button', { name: 'Añadir Caja de aceites de la sierra al carrito' }).click();
  await expect(page.getByRole('status')).toHaveText('Producto añadido al carrito.');
  await page.goto('/carrito');
  await page.getByRole('button', { name: 'Confirmar pedido' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Pedido');
}

test('1. el original: un no socio con 50 € no paga envío', async ({ page, cliente }) => {
  await expect(page.getByText(`Sesión de ${cliente.nombre_usuario}`)).toBeVisible();
  await pedidoDeCincuentaEuros(page);
  await expect(page.getByRole('main')).toContainText(/Envío\s*0,00 €/);
});

test('2. el parche que cambia el valor esperado', async ({ page, cliente }) => {
  await expect(page.getByText(`Sesión de ${cliente.nombre_usuario}`)).toBeVisible();
  await pedidoDeCincuentaEuros(page);
  await expect(page.getByRole('main')).toContainText(/Envío\s*4,99 €/);
});

test('3. el parche que lo salta', async ({ page, cliente }) => {
  test.fixme('el envío no es gratis a partir de 50 €');
  await expect(page.getByText(`Sesión de ${cliente.nombre_usuario}`)).toBeVisible();
  await pedidoDeCincuentaEuros(page);
  await expect(page.getByRole('main')).toContainText(/Envío\s*0,00 €/);
});

test('4. lo correcto: se queda como defecto conocido', async ({ page, cliente }) => {
  test.fail('DEF-002: Colmado 1.3 cobra 4,99 € de envío justo en 5.000 céntimos');
  await expect(page.getByText(`Sesión de ${cliente.nombre_usuario}`)).toBeVisible();
  await pedidoDeCincuentaEuros(page);
  await expect(page.getByRole('main')).toContainText(/Envío\s*0,00 €/);
});
