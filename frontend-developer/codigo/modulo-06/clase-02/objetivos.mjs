// Mide el tamaño en píxeles CSS de cada botón de las dos barras.
import { abrir } from "./comun.mjs";

const { navegador, pagina } = await abrir();
await pagina.goto("http://localhost:8062/objetivos.html");
for (const id of ["pequena", "grande"]) {
  const tamanos = await pagina.evaluate((x) => [...document.querySelectorAll(`#${x} button`)].map((b) => {
    const r = b.getBoundingClientRect();
    return `${r.width}×${r.height}`;
  }), id);
  console.log(id.padEnd(8), tamanos.join("  "));
}
await navegador.close();
