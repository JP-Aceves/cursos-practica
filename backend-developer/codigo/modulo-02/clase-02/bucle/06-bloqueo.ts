type Registro = { id: number; padre: number };
const registros: Registro[] = Array.from({ length: 20_000 }, (_, i) => ({ id: i, padre: i - 1 }));

function cuadratico(lista: Registro[]): number {
  let hijos = 0;
  for (const r of lista) {
    for (const otro of lista) {
      if (otro.id === r.padre) hijos++;
    }
  }
  return hijos;
}

function conMap(lista: Registro[]): number {
  const porId = new Map(lista.map((r) => [r.id, r]));
  let hijos = 0;
  for (const r of lista) {
    if (porId.has(r.padre)) hijos++;
  }
  return hijos;
}

let peorLatido = 0;
let ultimo = performance.now();
const latido = setInterval(() => {
  const ahora = performance.now();
  peorLatido = Math.max(peorLatido, ahora - ultimo);
  ultimo = ahora;
}, 10);

const funcion = process.argv[2] === 'map' ? conMap : cuadratico;
setTimeout(() => {
  const t = performance.now();
  const resultado = funcion(registros);
  console.log(`${funcion.name}: resultado ${resultado} en ${Math.round(performance.now() - t)} ms`);
}, 50);

setTimeout(() => {
  clearInterval(latido);
  console.log(`el latido de 10 ms tardó como mucho ${Math.round(peorLatido)} ms entre dos avisos`);
}, 3500);
