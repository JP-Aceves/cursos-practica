type Libro = { titulo: string; paginas: number };
const dune: Libro = { titulo: 'Dune', paginas: 620 };

function campo<T, K extends keyof T>(objeto: T, clave: K): T[K] {
  return objeto[clave];
}
function campoFlojo<T>(objeto: T, clave: keyof T): T[keyof T] {
  return objeto[clave];
}

const a: number = campo(dune, 'titulo');
const b: number = campoFlojo(dune, 'titulo');
console.log(a, b);
