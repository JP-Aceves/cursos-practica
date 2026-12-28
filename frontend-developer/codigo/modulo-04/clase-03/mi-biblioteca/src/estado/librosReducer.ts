import type { Libro } from '../tipos.ts';

export type Accion =
  | { tipo: 'anadir'; id: string; titulo: string; autor: string }
  | { tipo: 'alternar-favorito'; id: string }
  | { tipo: 'borrar'; id: string };

export function librosReducer(libros: Libro[], accion: Accion): Libro[] {
  switch (accion.tipo) {
    case 'anadir':
      return [
        ...libros,
        {
          id: accion.id,
          titulo: accion.titulo,
          autor: accion.autor,
          estado: 'por-leer',
          paginas: 100,
          favorito: false,
        },
      ];
    case 'alternar-favorito':
      return libros.map((l) => (l.id === accion.id ? { ...l, favorito: !l.favorito } : l));
    case 'borrar':
      return libros.filter((l) => l.id !== accion.id);
    default: {
      const sinCubrir: never = accion;
      return sinCubrir;
    }
  }
}
