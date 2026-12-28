const lectura = { id: 1, titulo: "Dune", tema: "ficción", paginas: 620 };

const { titulo, paginas, editorial = "sin editorial" } = lectura;
console.log(titulo, paginas, editorial);

const { id, ...resto } = lectura;
console.log(id, resto);

const leida = { ...lectura, leida: true, paginas: 600 };
console.log(leida);
console.log(lectura);

const alias = lectura;
alias.paginas = 1;
console.log(lectura.paginas);

const [primero, , tercero] = ["a", "b", "c"];
console.log(primero, tercero);

const mas = [...[1, 2], ...[3, 4]];
console.log(mas);

function sumarTodo(...numeros) {
  return numeros.reduce((s, n) => s + n, 0);
}
console.log(sumarTodo(1, 2, 3));

const anidada = { autor: { nombre: "Herbert" } };
const superficial = { ...anidada };
superficial.autor.nombre = "otro";
console.log(anidada.autor.nombre);
