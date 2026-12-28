const visitas = new Map();
for (const palabra of ["a", "b", "a", "c", "a"]) {
  visitas.set(palabra, (visitas.get(palabra) ?? 0) + 1);
}
console.log(visitas);
console.log(Object.fromEntries(visitas));
console.log("toString" in {}, new Map().has("toString"));
console.log(Object.keys({ b: 1, 2: 1, a: 1, 1: 1 }), [...new Map([["b", 1], [2, 1], ["a", 1], [1, 1]]).keys()]);
