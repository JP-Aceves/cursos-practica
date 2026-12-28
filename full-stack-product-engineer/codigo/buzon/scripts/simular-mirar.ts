// ¿Cuántos falsos positivos da mirar un A/B antes de tiempo? Un A/A: las dos variantes son iguales,
// así que todo «significativo» es un error. Cada simulación reparte visitantes de dos en dos hasta
// 150 por variante y hace un contraste de dos proporciones (z de dos colas, nivel nominal del 5 %).
const CONVERSION = 0.1;
const POR_VARIANTE = 150;
const SIMULACIONES = 20_000;
const Z_CRITICO = 1.96;
const PRIMERA_MIRADA = 10; // con menos visitantes el contraste no tiene sentido

// Generador con semilla: cada ejecución da los mismos números.
function mulberry32(semilla: number) {
  let a = semilla;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function z(exitosA: number, exitosB: number, n: number): number {
  const mezcla = (exitosA + exitosB) / (2 * n);
  const varianza = mezcla * (1 - mezcla) * (2 / n);
  return varianza === 0 ? 0 : (exitosA / n - exitosB / n) / Math.sqrt(varianza);
}

// `miradas`: en cuántos visitantes por variante se mira. Se para en la primera que sale significativa.
function falsosPositivos(miradas: ReadonlySet<number>, semilla: number): number {
  const azar = mulberry32(semilla);
  let errores = 0;
  for (let i = 0; i < SIMULACIONES; i++) {
    let a = 0;
    let b = 0;
    let parado = false;
    for (let n = 1; n <= POR_VARIANTE && !parado; n++) {
      if (azar() < CONVERSION) a++;
      if (azar() < CONVERSION) b++;
      if (miradas.has(n) && Math.abs(z(a, b, n)) > Z_CRITICO) parado = true;
    }
    if (parado) errores++;
  }
  return errores / SIMULACIONES;
}

const rango = (desde: number, hasta: number, paso: number) => {
  const salida = new Set<number>();
  for (let n = desde; n <= hasta; n += paso) salida.add(n);
  return salida;
};

const casos: [string, ReadonlySet<number>][] = [
  ['una sola mirada, al final (150)', new Set([POR_VARIANTE])],
  ['cinco miradas (cada 30)', rango(30, 150, 30)],
  ['diez miradas (cada 15)', rango(15, 150, 15)],
  ['tras cada pareja de visitantes (desde 10)', rango(PRIMERA_MIRADA, 150, 1)],
];

console.log(`A/A con conversión ${CONVERSION} y ${POR_VARIANTE} visitantes por variante, ${SIMULACIONES} simulaciones`);
for (const [nombre, miradas] of casos) {
  console.log(`${nombre.padEnd(44)} ${(100 * falsosPositivos(miradas, 2026)).toFixed(1)} % de falsos positivos`);
}
