// Ejemplo escrito a mano con los fallos que avisan la documentación y la guía del curso.
// No es salida de ningún modelo: el curso no tiene clave para ejecutarlos.
import { expect, test } from '@playwright/test';

test('registro correcto', async ({ page }) => {
  await page.goto('/registro');
  await page.fill('#nombre_usuario', 'usuario1');
  await page.fill('#correo', 'usuario1@colmado.test');
  await page.fill('#contrasena', 'contrasena-larga-123');
  await page.click('button[type=submit]');
  await page.waitForTimeout(2000);
  expect(page.url()).toBeTruthy();
});

test('registro con nombre corto', async ({ page }) => {
  await page.goto('/registro');
  await page.fill('#nombre_usuario', 'ab');
  await page.fill('#correo', 'ab@colmado.test');
  await page.fill('#contrasena', 'contrasena-larga-123');
  await page.click('button[type=submit]');
  await page.waitForTimeout(2000);
  expect(await page.locator('#errores').count()).toBe(1);
});
