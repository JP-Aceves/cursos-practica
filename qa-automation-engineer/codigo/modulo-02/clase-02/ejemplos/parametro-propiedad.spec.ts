import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

class PaginaDePrueba {
  constructor(private readonly page: Page) {}

  async abrir(): Promise<void> {
    await this.page.setContent('<h1>Colmado</h1>');
  }

  titulo() {
    return this.page.locator('h1');
  }
}

test('parameter property en un page object', async ({ page }) => {
  const pagina = new PaginaDePrueba(page);
  await pagina.abrir();
  await expect(pagina.titulo()).toHaveText('Colmado');
});
