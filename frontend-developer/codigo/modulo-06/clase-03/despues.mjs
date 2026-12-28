// Comprobaciones del Panel arreglado: dónde queda el foco al cancelar y al confirmar, y el movimiento reducido.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE ?? "playwright-core");

const navegador = await chromium.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
});
const pagina = await navegador.newPage();
await pagina.goto(process.argv[2]);
await pagina.waitForSelector("h1");
const foco = () => pagina.evaluate(() => `${document.activeElement?.tagName.toLowerCase()} «${(document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent ?? "").trim().slice(0, 30)}»`);
const quitar = pagina.getByRole("button", { name: /^Quitar Git/ }).first();

await quitar.focus();
await pagina.keyboard.press("Enter");
await pagina.waitForTimeout(150);
console.log("tras abrir, abierto:", await pagina.evaluate(() => !!document.querySelector("dialog[open]")), "· foco:", await foco());
await pagina.keyboard.press("Escape");
await pagina.waitForTimeout(150);
console.log("tras Escape, foco:", await foco());

await quitar.focus();
await pagina.keyboard.press("Enter");
await pagina.waitForTimeout(150);
await pagina.keyboard.press("Tab");
await pagina.keyboard.press("Enter");
await pagina.waitForTimeout(150);
console.log("tras confirmar, foco:", await foco(), "· cursos en la lista:", await pagina.locator("section[aria-labelledby=todos] article").count());

for (const movimiento of ["no-preference", "reduce"]) {
  await pagina.emulateMedia({ reducedMotion: movimiento });
  await pagina.getByRole("button", { name: "Guardar avance" }).click();
  await pagina.waitForTimeout(150);
  const animacion = await pagina.evaluate(() => getComputedStyle(document.querySelector("[aria-hidden=true].animate-spin")).animationName);
  console.log(`prefers-reduced-motion: ${movimiento.padEnd(13)} animación del indicador: ${animacion}`);
  await pagina.waitForTimeout(900);
}
await navegador.close();
