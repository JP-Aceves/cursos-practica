type ConTitulo = { titulo: string };

function rotular(libro: ConTitulo): string {
  return libro.titulo.toUpperCase();
}

const ficciones = { titulo: "Ficciones", paginas: 192, tema: "ficción" };
console.log(rotular(ficciones));
