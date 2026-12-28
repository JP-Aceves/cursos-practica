import { Link } from 'react-router';
import { useInterfaz } from '../estado/interfaz.ts';
import type { Libro } from '../tipos.ts';

type Props = {
  libro: Libro;
  onAlternarFavorito: (libro: Libro) => void;
  onBorrar: (id: string) => void;
};

export function TarjetaLibro({ libro, onAlternarFavorito, onBorrar }: Props) {
  const compacto = useInterfaz((s) => s.compacto);
  return (
    <li>
      <h2>
        <Link to={`/libros/${libro.id}`}>{libro.titulo}</Link>
      </h2>
      {!compacto && (
        <p>
          {libro.autor} · {libro.paginas} páginas
        </p>
      )}
      <button aria-pressed={libro.favorito} onClick={() => onAlternarFavorito(libro)}>
        {libro.favorito ? 'Quitar de favoritos' : 'Añadir a favoritos'}
      </button>
      <button onClick={() => onBorrar(libro.id)}>Borrar</button>
    </li>
  );
}
