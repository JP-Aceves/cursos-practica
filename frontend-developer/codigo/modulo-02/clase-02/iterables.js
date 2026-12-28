const lecturas = new Map([["Dune", 620], ["SICP", 657]]);
for (const titulo of lecturas.keys()) console.log(titulo);
for (const [titulo, paginas] of lecturas) console.log(titulo, paginas);
const claves = lecturas.keys();
console.log(claves);
console.log(Array.isArray(claves), typeof claves.map);
console.log(Array.from(lecturas.keys()).map((t) => t.toUpperCase()));
console.log(lecturas.keys().map((t) => t.toUpperCase()).toArray());
for (const letra of "ñu") console.log(letra);
const o = { a: 1, b: 2 };
console.log(Object.entries(o));
for (const [k, v] of Object.entries(o)) console.log(k, v);
console.log(Object.fromEntries(new Map([["x", 1]])));
try {
  for (const x of o) console.log(x);
} catch (error) {
  console.log(error.name + ": " + error.message);
}
