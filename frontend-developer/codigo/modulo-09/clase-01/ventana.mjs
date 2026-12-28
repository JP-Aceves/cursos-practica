// Simula la ventana de 28 días de CrUX: cada día entran 40 visitas y salen las del día más viejo.
function percentil(valores, p) {
  const orden = [...valores].sort((a, b) => a - b);
  return orden[Math.ceil(p * orden.length) - 1];
}
function azar(semilla) {
  return () => {
    semilla = (semilla + 0x6d2b79f5) | 0;
    let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = azar(42);
const visita = (centro) => Number((centro * (0.6 + rnd() * 0.9)).toFixed(2));
const dia = (centro) => Array.from({ length: 40 }, () => visita(centro));

// 28 días antes del arreglo (LCP típico 3,4 s) y 35 días después (1,9 s).
const dias = [...Array.from({ length: 28 }, () => dia(3.4))];
console.log('día  p75 de la ventana');
console.log(' -1  ' + percentil(dias.flat(), 0.75).toFixed(2));
for (let d = 0; d < 35; d++) {
  dias.push(dia(1.9));
  const ventana = dias.slice(-28).flat();
  if (d % 3 === 2 || d === 0) console.log(String(d + 1).padStart(3) + '  ' + percentil(ventana, 0.75).toFixed(2));
}
