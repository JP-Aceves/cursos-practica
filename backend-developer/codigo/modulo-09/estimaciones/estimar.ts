// Cuentas de servilleta del acortador de URLs. Todo son supuestos nuestros: se escriben arriba y se cambian ahí.
const SEG_MES = 30 * 24 * 3600;
const enlacesMes = 10_000_000;
const lecturasPorEnlace = 100;
const bytesPorEnlace = 500;
const anios = 5;
const factorDePico = 3; // el pico es unas 3 veces la media

const escPorSeg = enlacesMes / SEG_MES;
const lecPorSeg = escPorSeg * lecturasPorEnlace;
const almacenamientoGB =
  (enlacesMes * 12 * anios * bytesPorEnlace) / 1e9;

console.log({
  escrituraPorSeg: escPorSeg.toFixed(1),
  lecturaPorSeg: lecPorSeg.toFixed(0),
  picoDeLectura: (lecPorSeg * factorDePico).toFixed(0),
  almacenamientoGB,
});
