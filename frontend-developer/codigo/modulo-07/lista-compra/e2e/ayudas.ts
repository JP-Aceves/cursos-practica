import { expect, type Page } from '@playwright/test'

export async function entrar(page: Page) {
  await page.goto('/')
  await page.getByLabel('Usuario').fill('ana')
  await page.getByLabel('Clave').fill('cesta-2026')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('heading', { name: 'Hola, ana' })).toBeVisible()
}
