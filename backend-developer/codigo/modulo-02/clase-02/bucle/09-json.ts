const filas = Array.from({ length: 450_000 }, (_, i) => ({ id: i, texto: `nota número ${i}`, etiquetas: ['a', 'b'] }));
const t0 = performance.now();
const texto = JSON.stringify(filas);
const t1 = performance.now();
JSON.parse(texto);
const t2 = performance.now();
console.log(`${Math.round(texto.length / 1e6)} MB: stringify ${Math.round(t1 - t0)} ms, parse ${Math.round(t2 - t1)} ms`);
