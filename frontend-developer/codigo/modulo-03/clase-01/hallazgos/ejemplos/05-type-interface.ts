interface Libro {
  titulo: string;
}
interface Libro {
  paginas: number;
}
const dune: Libro = { titulo: "Dune", paginas: 620 };

type Hallazgo = { id: string };
type Hallazgo = { nota: string };

console.log(dune);
