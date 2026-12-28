// Ejercicio 8: cuántas series crea una etiqueta. Una serie por cada combinación de valores.
const rutas = 6;
const metodos = 2;
const codigos = 5; // 200, 201, 400, 404 y 500
const base = rutas * metodos * codigos;
const usuarios = 100_000;

console.log('sin user_id      :', base, 'series');
console.log('con user_id      :', base * usuarios, 'series');
const bytesPorSerie = 3_000; // supuesto grueso: la memoria por serie varía mucho
console.log('memoria (supuesto):', ((base * usuarios * bytesPorSerie) / 1e9).toFixed(1), 'GB');
