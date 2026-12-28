// Pasa los cinco puntos de la lista de comprobación de un modal.
import { abrir } from "./comun.mjs";

const pagina_ = process.argv[2] ?? "dialogo.html";
const { navegador, pagina } = await abrir();
await pagina.goto(`http://localhost:8062/${pagina_}`);
const activo = () => pagina.evaluate(() => document.activeElement?.id);
await pagina.focus("#abrir");
await pagina.keyboard.press("Enter");
console.log("1. nombre accesible:", await pagina.evaluate(() => {
  const d = document.getElementById("borrar");
  return document.getElementById(d.getAttribute("aria-labelledby")).textContent;
}));
console.log("2. foco al abrir:", await activo());
const vistos = new Set();
for (let i = 0; i < 6; i++) { await pagina.keyboard.press("Tab"); vistos.add(await activo()); }
console.log("3. con 6 Tab el foco pasó por:", [...vistos].join(", "));
await pagina.keyboard.press("Escape");
console.log("4. tras Escape, abierto:", await pagina.evaluate(() => document.getElementById("borrar").open));
console.log("5. foco al cerrar:", await activo());
await navegador.close();
