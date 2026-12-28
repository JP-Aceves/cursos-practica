import { expect, test } from '../../fixtures.ts';

test.use({ storageState: { cookies: [], origins: [] } });

test('la navegación principal, como árbol de accesibilidad', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('navigation', { name: 'Principal' })).toMatchAriaSnapshot(`
    - navigation "Principal":
      - list:
        - listitem:
          - link "Catálogo"
        - listitem:
          - link "Carrito"
        - listitem:
          - link "Pedidos"
        - listitem:
          - link "Contacto"
        - listitem:
          - link "Ayuda"
        - listitem:
          - link "Entrar"
        - listitem:
          - link "Crear cuenta"
  `);
});

test('el buscador del catálogo', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('search')).toMatchAriaSnapshot(`
    - search:
      - text: Buscar productos
      - searchbox "Buscar productos"
      - button "Buscar"
  `);
});

test('lo que el árbol enseña de las preguntas frecuentes', async ({ page }) => {
  await page.goto('/ayuda');
  const respuestas = page.frameLocator('iframe[title="Preguntas frecuentes"]').getByRole('region', { name: 'Respuestas' });
  console.log(await respuestas.ariaSnapshot());
});
