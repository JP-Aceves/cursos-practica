import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE ?? "playwright-core");

export async function abrir(opciones = {}) {
  const navegador = await chromium.launch({
    executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  });
  const contexto = await navegador.newContext(opciones);
  const pagina = await contexto.newPage();
  return { navegador, pagina };
}
