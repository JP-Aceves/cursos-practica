type Libro = { titulo: string };
type Estado = { cargando: boolean; error?: string; datos?: Libro[] };

const absurdo: Estado = { cargando: true, error: 'HTTP 500', datos: [{ titulo: 'Dune' }] };
console.log(absurdo);
