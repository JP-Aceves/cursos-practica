function crearContador(inicio = 0) {
  let cuenta = inicio;
  return function () {
    cuenta = cuenta + 1;
    return cuenta;
  };
}

const paginas = crearContador();
const capitulos = crearContador(10);
console.log(paginas());
console.log(paginas());
console.log(capitulos());
console.log(paginas());

const fns = [];
for (var i = 0; i < 3; i++) {
  fns.push(() => i);
}
console.log(fns.map((f) => f()));
const fns2 = [];
for (let k = 0; k < 3; k++) {
  fns2.push(() => k);
}
console.log(fns2.map((f) => f()));
