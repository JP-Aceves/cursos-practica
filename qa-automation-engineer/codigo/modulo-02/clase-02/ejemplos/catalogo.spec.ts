import { expect, test } from '@playwright/test';
import { PaginaCatalogo } from '../../paginas/catalogo.ts';

test('buscar «taza» deja dos productos', async ({ page }) => {
  const catalogo = new PaginaCatalogo(page);
  await catalogo.abrir();
  await catalogo.buscar('taza');
  await expect(catalogo.productos).toHaveCount(2);
  await expect(catalogo.recuento).toHaveText('2 productos');
});
