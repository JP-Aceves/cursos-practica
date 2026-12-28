type Libro = { titulo: string };

const crudo: unknown = JSON.parse('{"titulo": 3}');
const libro = crudo as Libro;
console.log(libro.titulo.toUpperCase());
