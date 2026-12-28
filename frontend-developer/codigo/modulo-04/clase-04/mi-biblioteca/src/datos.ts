import type { Libro } from './tipos.ts';

export const LIBROS: Libro[] = [
  { id: 'l1', titulo: 'Walden', autor: 'Henry David Thoreau', estado: 'leido', paginas: 352, favorito: true },
  { id: 'l2', titulo: 'Rayuela', autor: 'Julio Cortázar', estado: 'leyendo', paginas: 600, favorito: false },
  { id: 'l3', titulo: 'El Aleph', autor: 'Jorge Luis Borges', estado: 'por-leer', paginas: 192, favorito: false },
];
