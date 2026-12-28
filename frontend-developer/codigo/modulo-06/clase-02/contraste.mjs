// Contraste WCAG 2.x entre pares de colores. Uso: node contraste.mjs [ruta a tokens.json]
// Sin argumento lee tokens.json, el del Panel de cursos del módulo 05.
import { readFileSync } from "node:fs";

const tokens = JSON.parse(readFileSync(process.argv[2] ?? new URL("./tokens.json", import.meta.url), "utf8"));

function canal(c) {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}
function luminancia(hex) {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * canal((n >> 16) & 255) + 0.7152 * canal((n >> 8) & 255) + 0.0722 * canal(n & 255);
}
export function contraste(a, b) {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (oscuro + 0.05);
}

// [nombre, color de delante, color de detrás, umbral]
const pares = [
  ["Texto: tinta sobre superficie", "tinta", "superficie", 4.5],
  ["Texto del botón primario: marca-contraste sobre marca", "marca-contraste", "marca", 4.5],
  ["Texto de error: peligro sobre superficie", "peligro", "superficie", 4.5],
  ["Anillo de foco: marca sobre superficie", "marca", "superficie", 3],
  ["Borde de un campo: borde sobre superficie", "borde", "superficie", 3],
];
for (const tema of ["claro", "oscuro"]) {
  console.log(`\nTema ${tema}`);
  for (const [nombre, delante, detras, umbral] of pares) {
    const r = contraste(tokens[tema][delante].$value, tokens[tema][detras].$value);
    console.log(`${r.toFixed(2).padStart(6)}:1  umbral ${umbral}  ${r >= umbral ? "cumple" : "NO cumple"}  ${nombre}`);
  }
}
