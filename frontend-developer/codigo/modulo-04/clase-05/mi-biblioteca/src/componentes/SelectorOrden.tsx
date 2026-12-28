import type { Orden } from '../tipos.ts';

const OPCIONES: { valor: Orden; texto: string }[] = [
  { valor: 'titulo', texto: 'Título' },
  { valor: 'autor', texto: 'Autor' },
  { valor: 'paginas', texto: 'Páginas' },
];

type Props = { orden: Orden; onElegir: (orden: Orden) => void };

export function SelectorOrden({ orden, onElegir }: Props) {
  return (
    <div>
      {OPCIONES.map((o) => (
        <button key={o.valor} aria-pressed={orden === o.valor} onClick={() => onElegir(o.valor)}>
          {o.texto}
        </button>
      ))}
    </div>
  );
}
