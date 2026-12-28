// Pasa axe-core 4.14.1 por una página para contrastar la ronda manual.
// axe y su integración con Playwright se explican en el módulo 07; aquí solo se lee su resultado.
// Uso: AXE_CORE=<ruta a axe.min.js> node axe.mjs <url> [dialogo]
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE ?? "playwright-core");

const navegador = await chromium.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
});
const pagina = await navegador.newPage();
await pagina.goto(process.argv[2]);
await pagina.waitForSelector("h1");
if (process.argv[3] === "dialogo") await pagina.getByRole("button", { name: /^Quitar/ }).first().click();
await pagina.addScriptTag({ content: readFileSync(process.env.AXE_CORE, "utf8") });
const resultado = await pagina.evaluate(() =>
  axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }),
);
console.log(`axe-core ${resultado.testEngine.version}`);
console.log(`violaciones: ${resultado.violations.length} · por revisar (incomplete): ${resultado.incomplete.length}`);
for (const v of resultado.violations) console.log(`  [${v.impact}] ${v.id}: ${v.nodes.length} elemento(s)`);
for (const v of resultado.incomplete) console.log(`  por revisar: ${v.id}: ${v.nodes.length} elemento(s)`);
await navegador.close();
