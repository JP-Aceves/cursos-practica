import { test, expect } from '@playwright/test'
import { entrar } from './ayudas.ts'

test('la entrada no cambia sin querer', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveScreenshot('entrada.png')
})

test('la lista en modo oscuro no cambia sin querer', async ({ page }) => {
  await entrar(page)
  await page.getByRole('button', { name: 'Modo oscuro' }).click()
  await expect(page).toHaveScreenshot('lista-oscuro.png')
})
