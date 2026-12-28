type Libro = { titulo: string };

function asegurarLibro(x: unknown): asserts x is Libro {
  if (typeof x !== 'object') throw new Error('No es un libro');
}

const dato: unknown = { titulo: 3 };
asegurarLibro(dato);
console.log(dato.titulo.toUpperCase());
