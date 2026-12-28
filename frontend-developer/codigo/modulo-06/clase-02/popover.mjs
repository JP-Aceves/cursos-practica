// Qué hace el navegador con un popover: aria-expanded en el botón y foco al cerrar.
import { abrir } from "./comun.mjs";

const { navegador, pagina } = await abrir();
await pagina.goto("http://localhost:8062/popover.html");
const cdp = await pagina.context().newCDPSession(pagina);
const expandido = async () => {
  const { nodes } = await cdp.send("Accessibility.getFullAXTree");
  const n = nodes.find((x) => !x.ignored && x.role?.value === "button" && x.name?.value === "¿Qué es esto?");
  return n?.properties?.find((p) => p.name === "expanded")?.value.value;
};
console.log("cerrado, expanded:", await expandido());
await pagina.focus("#abrir");
await pagina.keyboard.press("Enter");
console.log("abierto, expanded:", await expandido(), "· foco en:", await pagina.evaluate(() => document.activeElement?.id));
await pagina.keyboard.press("Tab");
console.log("tras Tab, foco en:", await pagina.evaluate(() => document.activeElement?.id));
await pagina.keyboard.press("Escape");
console.log(
  "tras Escape, popover abierto:",
  await pagina.evaluate(() => document.getElementById("ayuda").matches(":popover-open")),
  "· foco en:",
  await pagina.evaluate(() => document.activeElement?.id),
);
await navegador.close();
