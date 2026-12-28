// Prueba con teclado real cada versión del botón: ¿recibe el foco con Tab?, ¿responde a Intro y a Espacio?
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE ?? "playwright-core");

const navegador = await chromium.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
});
const pagina = await navegador.newPage();
const cdp = await pagina.context().newCDPSession(pagina);

for (const id of ["a", "b", "c", "d"]) {
  await pagina.goto("http://localhost:8061/falso-boton.html");
  const { nodes } = await cdp.send("Accessibility.getFullAXTree");
  const raiz = await cdp.send("Runtime.evaluate", { expression: `document.getElementById('${id}')` });
  const { node } = await cdp.send("DOM.describeNode", { objectId: raiz.result.objectId });
  const ax = nodes.find((n) => n.backendDOMNodeId === node.backendNodeId);
  const rol = ax?.role?.value;

  // Tab hasta llegar al elemento (como mucho 5 pulsaciones).
  let enfocado = false;
  for (let i = 0; i < 5 && !enfocado; i++) {
    await pagina.keyboard.press("Tab");
    enfocado = await pagina.evaluate((x) => document.activeElement?.id === x, id);
  }
  let intro = 0;
  let espacio = 0;
  if (enfocado) {
    await pagina.keyboard.press("Enter");
    intro = await pagina.evaluate((x) => veces[x], id);
    await pagina.keyboard.press("Space");
    espacio = (await pagina.evaluate((x) => veces[x], id)) - intro;
  }
  console.log(`${id}  rol: ${rol}  foco con Tab: ${enfocado ? "sí" : "no"}  Intro: ${intro}  Espacio: ${espacio}`);
}
await navegador.close();
