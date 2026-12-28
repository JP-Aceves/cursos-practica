import AxeBuilder from "@axe-core/playwright";
import { test, expect, type Page } from "@playwright/test";

const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function analizar(page: Page) {
  const resultado = await new AxeBuilder({ page }).withTags(ETIQUETAS).analyze();
  return resultado.violations.map((v) => `${v.id}: ${v.nodes.length}`);
}

test("la página de cursos no tiene fallos detectables", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await analizar(page)).toEqual([]);
});

test("el diálogo de quitar un curso no tiene fallos detectables", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^Quitar/ }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(await analizar(page)).toEqual([]);
});

test("el estado de guardar no tiene fallos detectables", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Guardar avance" }).click();
  await expect(page.getByRole("status")).toHaveText("Avance guardado");
  expect(await analizar(page)).toEqual([]);
});
