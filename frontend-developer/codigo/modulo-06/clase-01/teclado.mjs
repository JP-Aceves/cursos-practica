// Pulsa Tab hasta el elemento con el id dado, luego Intro, y dice si el contenido se abrió.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE ?? "playwright-core");

const [url, id] = process.argv.slice(2);
const navegador = await chromium.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
});
const pagina = await navegador.newPage();
await pagina.goto(url);
let enfocado = false;
for (let i = 0; i < 5 && !enfocado; i++) {
  await pagina.keyboard.press("Tab");
  enfocado = await pagina.evaluate((x) => document.activeElement?.id === x, id);
}
console.log("foco con Tab:", enfocado ? "sí" : "no");
if (enfocado) await pagina.keyboard.press("Enter");
console.log("párrafo visible:", await pagina.evaluate(() => !document.getElementById("cuidados").hidden));
console.log("aria-expanded:", await pagina.evaluate((x) => document.getElementById(x).getAttribute("aria-expanded"), id));
await navegador.close();
