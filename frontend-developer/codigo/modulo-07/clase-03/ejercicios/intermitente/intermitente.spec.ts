import { test, expect } from '@playwright/test'

test('crea tres productos seguidos', async ({ page }) => {
  await page.goto('/intermitente.html')
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: 'Añadir producto' }).click()
  }
  await page.waitForTimeout(100)
  expect(await page.getByRole('listitem').count()).toBe(3)
})
