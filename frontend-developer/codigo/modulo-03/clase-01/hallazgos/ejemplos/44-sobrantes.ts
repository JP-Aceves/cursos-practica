type ConTitulo = { titulo: string };
function rotular(libro: ConTitulo): string {
  return libro.titulo.toUpperCase();
}
console.log(rotular({ titulo: "x", paginas: 1 }));
