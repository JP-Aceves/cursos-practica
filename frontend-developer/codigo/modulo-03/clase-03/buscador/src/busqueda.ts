import type { Criterio, Libro } from './tipos.ts';

const COMPARADORES: Record<Criterio, (a: Libro, b: Libro) => number> = {
  titulo: (a, b) => a.titulo.localeCompare(b.titulo, 'es'),
  tema: (a, b) => a.tema.localeCompare(b.tema, 'es'),
  paginas: (a, b) => a.paginas - b.paginas,
};

export function filtrar(libros: Libro[], texto: string): Libro[] {
  const buscado = texto.trim().toLowerCase();
  return libros.filter((libro) => libro.titulo.toLowerCase().includes(buscado));
}

export function ordenar(libros: Libro[], criterio: Criterio): Libro[] {
  return libros.toSorted(COMPARADORES[criterio]);
}
