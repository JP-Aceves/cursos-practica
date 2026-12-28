class Lectura {
  #notas = [];
  constructor(titulo, paginas) {
    this.titulo = titulo;
    this.paginas = paginas;
  }
  anotar(texto) {
    this.#notas.push(texto);
    return this.#notas.length;
  }
  get resumen() {
    return `${this.titulo} (${this.paginas} págs.)`;
  }
}
const dune = new Lectura("Dune", 620);
console.log(dune.resumen);
console.log(dune.anotar("Empieza fuerte"));
console.log(dune);
console.log(dune.notas, typeof dune.anotar);
try {
  new Function("l", "return l.#notas");
} catch (error) {
  console.log(error.name);
}
class Libro extends Lectura {
  constructor(titulo, paginas, autor) {
    super(titulo, paginas);
    this.autor = autor;
  }
}
console.log(new Libro("SICP", 657, "Abelson").resumen);
const wm = new WeakMap();
const clave = {};
wm.set(clave, "dato");
console.log(wm.get(clave), wm.has({}));
