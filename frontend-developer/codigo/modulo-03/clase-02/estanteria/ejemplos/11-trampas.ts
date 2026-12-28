function etiqueta(valor: string | number | null): string {
  if (valor) return `valor: ${valor}`;
  return 'vacío';
}
console.log(etiqueta('Dune'), '|', etiqueta(''), '|', etiqueta(0), '|', etiqueta(null));
console.log(typeof null);

function cuantos(lista: string[] | null): number {
  if (typeof lista === 'object') return lista.length;
  return 0;
}
console.log(cuantos(['a', 'b']));
