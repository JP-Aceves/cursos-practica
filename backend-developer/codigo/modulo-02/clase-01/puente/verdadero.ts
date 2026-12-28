const valores = [0, '', '0', [], {}, null, undefined, NaN];
console.log(valores.map((v) => Boolean(v)).join(' '));
const lista = [10, 20, 30];
console.log(lista[5], lista[-1], lista.at(-1));
function porDefecto(valor: number | null) {
  return [valor || 5, valor ?? 5];
}
console.log(porDefecto(0), porDefecto(null));
const vacio: { campo?: { hondo: number } } = {};
console.log(vacio.campo?.hondo);
