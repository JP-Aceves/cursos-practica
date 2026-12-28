type Libro = { titulo: string; paginas: number };

function primero<T>(xs: T[]): T | undefined {
  return xs[0];
}

function longitud<T extends { length: number }>(x: T): number {
  return x.length;
}

function leerJSON<T>(texto: string): T {
  return JSON.parse(texto);
}

function ordenarPor<T, K extends keyof T>(items: T[], clave: K): T[] {
  return items.toSorted((a, b) => (a[clave] < b[clave] ? -1 : 1));
}

function campo<T, K extends keyof T>(objeto: T, clave: K): T[K] {
  return objeto[clave];
}

function registrar<T>(valor: T): void {
  console.log(valor);
}

const libros: Libro[] = [
  { titulo: 'SICP', paginas: 657 },
  { titulo: 'Dune', paginas: 620 },
];
console.log(primero(libros), longitud('Dune'));
console.log(ordenarPor(libros, 'paginas'));
console.log(campo(libros[0] as Libro, 'titulo'));
registrar('listo');

const n = leerJSON<number>('"hola"');
console.log(n.toFixed(1));
