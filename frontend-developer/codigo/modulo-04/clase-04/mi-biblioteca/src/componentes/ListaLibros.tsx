import type { Libro } from '../tipos.ts';
import { TarjetaLibro } from './TarjetaLibro.tsx';

type Props = {
  libros: Libro[];
  onAlternarFavorito: (libro: Libro) => void;
  onBorrar: (id: string) => void;
};

export function ListaLibros({ libros, onAlternarFavorito, onBorrar }: Props) {
  if (libros.length === 0) return <p>No hay libros.</p>;
  return (
    <ul>
      {libros.map((libro) => (
        <TarjetaLibro key={libro.id} libro={libro} onAlternarFavorito={onAlternarFavorito} onBorrar={onBorrar} />
      ))}
    </ul>
  );
}
