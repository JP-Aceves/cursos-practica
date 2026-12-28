// Recorre los enlaces con Mayús+Tab y cuenta cuántas veces el foco queda tapado por la cabecera fija.
import { abrir } from "./comun.mjs";

const { navegador, pagina } = await abrir();
for (const archivo of ["cabecera.html", "cabecera-padding.html"]) {
  await pagina.goto(`http://localhost:8062/${archivo}`);
  await pagina.evaluate(() => document.getElementById("e40").focus());
  let tapados = 0;
  for (let i = 0; i < 39; i++) {
    await pagina.keyboard.press("Shift+Tab");
    const r = await pagina.evaluate(() => document.activeElement.getBoundingClientRect().top);
    if (r < 64) tapados++;
  }
  console.log(`${archivo.padEnd(24)} enlaces con el foco tapado por la cabecera: ${tapados} de 39`);
}
await navegador.close();
