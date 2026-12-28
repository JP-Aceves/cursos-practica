import type { Filtro } from '../tipos.ts';

export const librosKeys = {
  all: ['libros'] as const,
  listas: ['libros', 'lista'] as const,
  lista: (filtro: Filtro) => ['libros', 'lista', filtro] as const,
  detalle: (id: string) => ['libros', id] as const,
};
