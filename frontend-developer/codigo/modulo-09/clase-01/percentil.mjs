function percentil(valores, p) {
  const orden = [...valores].sort((a, b) => a - b);
  return orden[Math.ceil(p * orden.length) - 1];
}

const lcp = [1.4, 1.6, 2.9, 1.5, 1.7, 3.4, 1.6, 3.9, 1.5, 1.8, 3.1, 1.7];
const media = lcp.reduce((a, b) => a + b) / lcp.length;
console.log('media', media.toFixed(2), 'p75', percentil(lcp, 0.75), 'p95', percentil(lcp, 0.95));
