// ¿Puede enfocarse un botón que está dentro de aria-hidden="true"?
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE ?? "playwright-core");

const navegador = await chromium.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
});
const pagina = await navegador.newPage();
await pagina.goto("http://localhost:8061/aria-hidden.html");
await pagina.keyboard.press("Tab");
console.log("Elemento con el foco tras Tab:", await pagina.evaluate(() => document.activeElement?.id));
await navegador.close();
