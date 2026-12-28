// Recorre la página con Tab y dice en qué orden recibe el foco cada elemento.
import { abrir } from "./comun.mjs";

const { navegador, pagina } = await abrir();
await pagina.goto("http://localhost:8062/tabindex.html");
const orden = [];
for (let i = 0; i < 8; i++) {
  await pagina.keyboard.press("Tab");
  orden.push(await pagina.evaluate(() => document.activeElement?.id || document.activeElement?.tagName));
}
console.log("Orden con Tab:", orden.join(" → "));
await pagina.evaluate(() => document.getElementById("menos").focus());
console.log("Tras menos.focus():", await pagina.evaluate(() => document.activeElement?.id));
await navegador.close();
