// Comprueba título y foco al cambiar de página en olivar-react. Uso: node ruta.mjs <url>
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE ?? "playwright-core");

const navegador = await chromium.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
});
const pagina = await navegador.newPage();
await pagina.goto(process.argv[2]);
await pagina.waitForSelector("h1");
const estado = () =>
  pagina.evaluate(() => ({
    titulo: document.title,
    foco: document.activeElement?.tagName,
    texto: document.activeElement?.textContent?.slice(0, 20),
  }));
console.log("al cargar:", await estado());
await pagina.click("text=Programas");
await pagina.waitForFunction(() => document.querySelector("h1")?.textContent === "Programas");
console.log("tras pulsar «Programas»:", await estado());
await navegador.close();
