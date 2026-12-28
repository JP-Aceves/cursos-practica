import type { Libro } from '../tipos.ts';

type Props = { libro: Libro; onElegir: (id: string) => void };

export function TarjetaLibro({ libro, onElegir }: Props) {
  return (
    <li>
      <h2>{libro.titulo}</h2>
      <p>
        {libro.autor} · {libro.paginas} páginas
      </p>
      {libro.favorito && <p>Favorito</p>}
      <button onClick={() => onElegir(libro.id)}>Ver detalle</button>
    </li>
  );
}
