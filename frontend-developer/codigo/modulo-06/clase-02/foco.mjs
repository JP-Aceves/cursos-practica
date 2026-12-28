// Mide el indicador de foco con teclado y con ratón, con colores normales y forzados.
import { abrir } from "./comun.mjs";

for (const forzados of [false, true]) {
  const { navegador, pagina } = await abrir({ forcedColors: forzados ? "active" : "none" });
  console.log(forzados ? "\nColores forzados (forced-colors: active)" : "Colores normales");
  for (const id of ["sin", "sombra", "anillo"]) {
    for (const como of ["teclado", "ratón"]) {
      await pagina.goto("http://localhost:8062/foco.html");
      if (como === "teclado") {
        for (let i = 0; i < 3 && (await pagina.evaluate(() => document.activeElement?.id)) !== id; i++) await pagina.keyboard.press("Tab");
      } else {
        await pagina.click(`#${id}`);
      }
      const e = await pagina.evaluate((x) => {
        const s = getComputedStyle(document.getElementById(x));
        return { outline: `${s.outlineStyle} ${s.outlineWidth}`, sombra: s.boxShadow === "none" ? "none" : "sí" };
      }, id);
      console.log(`${id.padEnd(7)} ${como.padEnd(8)} outline: ${e.outline.padEnd(10)} box-shadow: ${e.sombra}`);
    }
  }
  await navegador.close();
}
