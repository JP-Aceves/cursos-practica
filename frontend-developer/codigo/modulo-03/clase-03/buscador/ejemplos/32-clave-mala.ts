type Libro = { titulo: string; paginas: number };
function ordenarPor<T, K extends keyof T>(items: T[], clave: K): T[] {
  return items.toSorted((a, b) => (a[clave] < b[clave] ? -1 : 1));
}
const libros: Libro[] = [];
console.log(ordenarPor(libros, 'autor'));
