import { test, expect } from '@playwright/test'

const LA_REGENTA = '/libros/23888c98-d098-431b-a163-fa33aa212bf3'

test('entrar, publicar y borrar una reseña propia', async ({ page }) => {
  await page.goto('/entrar')
  await page.getByLabel('Correo').fill('marcos@club.test')
  await page.getByLabel('Contraseña').fill('clave-de-marcos')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page).toHaveURL(/\/libros$/)

  await page.goto(LA_REGENTA)
  const texto = `Reseña de la prueba ${Date.now()}`
  await page.getByLabel('Tu reseña').fill(texto)
  await page.getByRole('button', { name: 'Publicar' }).click()
  await expect(page.getByText('Publicada.')).toBeVisible()
  await expect(page.getByText(texto)).toBeVisible()

  const fila = page.getByRole('listitem').filter({ hasText: texto })
  await fila.getByRole('button', { name: 'Borrar' }).click()
  await expect(page.getByText(texto)).toHaveCount(0)
})

test('sin sesión, Ajustes lleva a Entrar', async ({ page }) => {
  await page.goto('/ajustes')
  await expect(page).toHaveURL(/\/entrar$/)
})
