function sumar(a, b) {
  return a + b;
}
console.log(sumar(1, 2, 3));
console.log(sumar(1));

function precio(base, iva = 0.21) {
  return Math.round(base * (1 + iva));
}
console.log(precio(1000));
console.log(precio(1000, 0.1));
console.log(precio(1000, undefined));
console.log(precio(1000, null));
