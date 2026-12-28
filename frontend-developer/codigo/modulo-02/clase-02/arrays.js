const lecturas = [
  { id: 1, titulo: "Dune", tema: "ficción", paginas: 620 },
  { id: 2, titulo: "Clean Code", tema: "programación", paginas: 464 },
  { id: 3, titulo: "Ficciones", tema: "ficción", paginas: 192 },
  { id: 4, titulo: "SICP", tema: "programación", paginas: 657 },
];

const titulos = lecturas.map((l) => l.titulo);
const largas = lecturas.filter((l) => l.paginas > 450);
const total = lecturas.reduce((suma, l) => suma + l.paginas, 0);
const primeraCorta = lecturas.find((l) => l.paginas < 300);
const hayFiccion = lecturas.some((l) => l.tema === "ficción");

console.log(titulos);
console.log(largas.length, total);
console.log(primeraCorta);
console.log(hayFiccion);
console.log(lecturas.find((l) => l.paginas > 1000));

const orden = [10, 9, 1];
console.log(orden.sort());
const copia = [3, 1, 2];
const ordenada = copia.toSorted((a, b) => a - b);
console.log(copia, ordenada);

const fijas = [1, 2, 3];
const mutada = fijas.push(4);
console.log(fijas, mutada);
