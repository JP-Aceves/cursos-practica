// Mil peticiones con latencia simulada: 98 de cada 100 tardan unos 40 ms y 2 de cada 100 tardan unos 900 ms.
// Se usa una semilla fija para que cada ejecución dé lo mismo.
let semilla = 7;
const azar = () => ((semilla = (semilla * 48271) % 2147483647) / 2147483647);

const tiempos = Array.from({ length: 1000 }, () =>
  azar() < 0.02 ? 900 + azar() * 200 : 30 + azar() * 20);
tiempos.sort((a, b) => a - b);
const percentil = (q: number) =>
  tiempos[Math.ceil(q * tiempos.length) - 1]!;
const media = tiempos.reduce((a, b) => a + b, 0) / tiempos.length;

console.log(`media ${media.toFixed(0)} ms`);
console.log(`p50   ${percentil(0.5).toFixed(0)} ms`);
console.log(`p95   ${percentil(0.95).toFixed(0)} ms`);
console.log(`p99   ${percentil(0.99).toFixed(0)} ms`);
console.log(`max   ${percentil(1).toFixed(0)} ms`);
