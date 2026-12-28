import AxeBuilder from '@axe-core/playwright'
import { test, expect } from '@playwright/test'
import { entrar } from './ayudas.ts'

const ETIQUETAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

test('la entrada no tiene fallos detectables con axe', async ({ page }) => {
  await page.goto('/')
  const resultado = await new AxeBuilder({ page }).withTags(ETIQUETAS).analyze()
  expect(resultado.violations).toEqual([])
})

test('la lista no tiene fallos detectables con axe', async ({ page }) => {
  await entrar(page)
  const resultado = await new AxeBuilder({ page }).withTags(ETIQUETAS).analyze()
  expect(resultado.violations).toEqual([])
})

test('Tab recorre la entrada en orden y el foco se ve', async ({ page }) => {
  await page.goto('/')
  const orden = [
    page.getByRole('button', { name: 'Modo oscuro' }),
    page.getByLabel('Usuario'),
    page.getByLabel('Clave'),
    page.getByRole('button', { name: 'Entrar' }),
  ]
  for (const elemento of orden) {
    await page.keyboard.press('Tab')
    await expect(elemento).toBeFocused()
    await expect(elemento).toHaveCSS('outline-style', 'solid')
    await expect(elemento).toHaveCSS('outline-width', '3px')
  }
})
