// Ronda de auditoría del Panel de cursos: teclado, diálogo y aviso. Uso: node auditoria.mjs <url>
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE ?? "playwright-core");

const url = process.argv[2];
const navegador = await chromium.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
});
const pagina = await navegador.newPage({ viewport: { width: 1280, height: 800 } });
await pagina.goto(url);
await pagina.waitForSelector("h1");

const foco = () =>
  pagina.evaluate(() => {
    const e = document.activeElement;
    if (!e || e === document.body) return "(página)";
    const nombre = e.getAttribute("aria-label") ?? e.textContent?.trim().replace(/\s+/g, " ") ?? "";
    return `${e.tagName.toLowerCase()} «${nombre.slice(0, 28)}»`;
  });

console.log("1. Recorrido con Tab (los 14 primeros):");
for (let i = 1; i <= 14; i++) {
  await pagina.keyboard.press("Tab");
  console.log(`   ${String(i).padStart(2)}. ${await foco()}`);
}

console.log("\n2. Diálogo de quitar un curso:");
await pagina.reload();
await pagina.waitForSelector("h1");
const botonesQuitar = pagina.getByRole("button", { name: /^Quitar/ });
await botonesQuitar.first().focus();
await pagina.keyboard.press("Enter");
await pagina.waitForTimeout(200);
console.log("   foco justo después de abrir:", await foco());
const dentro = new Set();
for (let i = 0; i < 12; i++) {
  await pagina.keyboard.press("Tab");
  dentro.add(await pagina.evaluate(() => document.activeElement === document.body || !!document.activeElement?.closest("[role=dialog], dialog")));
}
console.log("   con 12 Tab, ¿el foco llegó alguna vez a algo de detrás del diálogo?:", dentro.has(false) ? "sí" : "no");
await pagina.keyboard.press("Escape");
await pagina.waitForTimeout(100);
console.log("   tras Escape, ¿sigue abierto?:", await pagina.evaluate(() => !!document.querySelector("[role=dialog][open], dialog[open], [role=dialog]")));

console.log("\n3. Aviso al guardar el avance:");
await pagina.reload();
await pagina.waitForSelector("h1");
const antes = await pagina.evaluate(() => [...document.querySelectorAll("[role=status],[role=alert]")].map((e) => `${e.getAttribute("role")}: «${e.textContent}»`));
console.log("   regiones vivas antes de pulsar:", JSON.stringify(antes));
await pagina.getByRole("button", { name: "Guardar avance" }).click();
await pagina.waitForTimeout(1200);
const despues = await pagina.evaluate(() => [...document.querySelectorAll("[role=status],[role=alert]")].map((e) => `${e.getAttribute("role")}: «${e.textContent}»`));
console.log("   regiones vivas con el mensaje:", JSON.stringify(despues));

console.log("\n4. Cambio de página (enlace «Resumen»):");
await pagina.reload();
await pagina.waitForSelector("h1");
await pagina.click("text=Resumen");
await pagina.waitForFunction(() => location.hash === "#/resumen");
await pagina.waitForTimeout(200);
console.log("   título:", await pagina.title(), "· foco en:", await foco());
await navegador.close();
