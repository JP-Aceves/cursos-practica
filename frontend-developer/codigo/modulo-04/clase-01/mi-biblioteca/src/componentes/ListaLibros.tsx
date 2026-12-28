import type { Libro } from '../tipos.ts';
import { TarjetaLibro } from './TarjetaLibro.tsx';

type Props = { libros: Libro[]; onElegir: (id: string) => void };

export function ListaLibros({ libros, onElegir }: Props) {
  if (libros.length === 0) return <p>No hay libros.</p>;
  return (
    <ul>
      {libros.map((libro) => (
        <TarjetaLibro key={libro.id} libro={libro} onElegir={onElegir} />
      ))}
    </ul>
  );
}
