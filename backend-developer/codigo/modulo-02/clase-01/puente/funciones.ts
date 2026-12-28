function crearContador() {
  let cuenta = 0;
  return () => ++cuenta;
}
const a = crearContador();
const b = crearContador();
console.log(a(), a(), a(), b());

function saludar(nombre?: string, tratamiento = 'Sr.') {
  return `${tratamiento} ${nombre}`;
}
console.log(saludar('Ada'), saludar(), saludar('Ada', 'Dra.', 'sobra'));
