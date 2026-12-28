function esPositivo(x: unknown): x is number {
  return typeof x === 'number' && x > 0;
}

function mostrar(valor: number | string): string {
  if (!esPositivo(valor)) {
    return valor.toUpperCase();
  }
  return valor.toFixed(1);
}

console.log(mostrar(2), mostrar('hola'));
console.log(mostrar(-5));
