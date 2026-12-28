const temasUnicos = (lecturas) => [...new Set(lecturas.map((l) => l.tema))];

function agruparPorTema(lecturas) {
  const grupos = new Map();
  for (const l of lecturas) {
    grupos.set(l.tema, [...(grupos.get(l.tema) ?? []), l]);
  }
  return grupos;
}

const lecturas = [
  { id: 1, titulo: "Dune", tema: "ficción" },
  { id: 2, titulo: "Clean Code", tema: "programación" },
  { id: 3, titulo: "Ficciones", tema: "ficción" },
];
console.log(temasUnicos(lecturas));
const grupos = agruparPorTema(lecturas);
console.log(grupos.size, grupos.get("ficción").map((l) => l.titulo));
for (const [tema, lista] of grupos) console.log(tema, lista.length);
console.log(lecturas.length);
