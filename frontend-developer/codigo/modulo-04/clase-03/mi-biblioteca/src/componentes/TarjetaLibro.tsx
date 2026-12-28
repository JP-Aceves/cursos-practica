import { useContext } from 'react';
import { ContextoCompacto } from '../compacto.ts';
import type { Libro } from '../tipos.ts';

type Props = {
  libro: Libro;
  onAlternarFavorito: (id: string) => void;
  onBorrar: (id: string) => void;
};

export function TarjetaLibro({ libro, onAlternarFavorito, onBorrar }: Props) {
  const compacto = useContext(ContextoCompacto);
  return (
    <li>
      <h2>{libro.titulo}</h2>
      {!compacto && (
        <p>
          {libro.autor} · {libro.paginas} páginas
        </p>
      )}
      <button aria-pressed={libro.favorito} onClick={() => onAlternarFavorito(libro.id)}>
        {libro.favorito ? 'Quitar de favoritos' : 'Añadir a favoritos'}
      </button>
      <button onClick={() => onBorrar(libro.id)}>Borrar</button>
    </li>
  );
}
