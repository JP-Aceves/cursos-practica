const lectura = { id: 1, titulo: "Dune", leida: false, nota: undefined, fecha: new Date(0) };
const texto = JSON.stringify(lectura);
console.log(texto);
console.log(typeof texto);
const vuelta = JSON.parse(texto);
console.log(vuelta);
console.log(vuelta.fecha instanceof Date);
console.log(JSON.stringify({ a: [1, 2] }, null, 2));
try {
  JSON.parse("{titulo: 'Dune'}");
} catch (error) {
  console.log(error.name + ": " + error.message);
}
