function contarPaginas() {
  for (var i = 0; i < 3; i++) {}
  for (let j = 0; j < 3; j++) {}
  console.log(i);
  console.log(typeof j);
}
contarPaginas();

try {
  console.log(titulo);
  let titulo = "Dune";
} catch (error) {
  console.log(error.name + ": " + error.message);
}

const total = 5;
try {
  total = 6;
} catch (error) {
  console.log(error.name + ": " + error.message);
}

console.log(saludar("Ana"));
function saludar(nombre) {
  return `Hola, ${nombre}`;
}
try {
  console.log(despedir("Ana"));
} catch (error) {
  console.log(error.name + ": " + error.message);
}
const despedir = (nombre) => `Adiós, ${nombre}`;
console.log(despedir("Ana"));
