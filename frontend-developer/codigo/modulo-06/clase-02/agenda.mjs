// Ejercicio 3: cuenta enlaces con el foco tapado por la cabecera de 56 px y mide los botones de icono.
import { abrir } from "./comun.mjs";

const { navegador, pagina } = await abrir();
for (const archivo of ["agenda.html", "agenda-arreglada.html"]) {
  await pagina.goto(`http://localhost:8062/${archivo}`);
  const tamanos = await pagina.evaluate(() => [...document.querySelectorAll(".iconos button")].map((b) => `${b.getBoundingClientRect().width}×${b.getBoundingClientRect().height}`));
  await pagina.evaluate(() => document.getElementById("d30").focus());
  let tapados = 0;
  for (let i = 0; i < 29; i++) {
    await pagina.keyboard.press("Shift+Tab");
    if ((await pagina.evaluate(() => document.activeElement.getBoundingClientRect().top)) < 56) tapados++;
  }
  console.log(`${archivo.padEnd(22)} tapados: ${tapados} de 29 · iconos: ${tamanos.join(" ")}`);
}
await navegador.close();
