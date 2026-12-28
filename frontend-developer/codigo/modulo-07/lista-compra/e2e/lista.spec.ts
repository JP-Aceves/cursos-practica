import { test, expect } from '@playwright/test'
import { entrar } from './ayudas.ts'

test('añade un producto a la lista', async ({ page }) => {
  await entrar(page)
  await page.getByLabel('Producto').fill('Leche')
  await page.getByRole('button', { name: 'Añadir' }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Leche' })).toBeVisible()
})
