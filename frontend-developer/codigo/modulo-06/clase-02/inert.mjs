// ¿Se puede llegar con Tab a lo que está dentro de inert? ¿Aparece en el árbol?
import { abrir } from "./comun.mjs";

const { navegador, pagina } = await abrir();
await pagina.goto("http://localhost:8062/inert.html");
const orden = [];
for (let i = 0; i < 3; i++) { await pagina.keyboard.press("Tab"); orden.push(await pagina.evaluate(() => document.activeElement?.id || "(página)")); }
console.log("Orden con Tab:", orden.join(" → "));
const cdp = await pagina.context().newCDPSession(pagina);
const { nodes } = await cdp.send("Accessibility.getFullAXTree");
const controles = nodes
  .filter((n) => !n.ignored && ["button", "link"].includes(n.role?.value))
  .map((n) => `${n.role.value} «${n.name.value}»`);
console.log("Botones y enlaces en el árbol:", controles.join(" | "));
await navegador.close();
