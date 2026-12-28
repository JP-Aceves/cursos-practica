const libro = { id: 'a1', titulo: 'Dune', paginas: 620 };

type Forma = typeof libro;
type Claves = keyof Forma;
type Titulo = Forma['titulo'];

const TEMAS = ['ficción', 'programación', 'ensayo'] as const;
type Tema = (typeof TEMAS)[number];

const claves: Claves[] = ['id', 'titulo', 'paginas'];
const titulo: Titulo = 'Dune';
const tema: Tema = 'ensayo';
console.log(claves, titulo, tema);

const mal1: Claves = 'autor';
const mal2: Tema = 'poesía';
const mal3: Titulo = 3;
console.log(mal1, mal2, mal3);
