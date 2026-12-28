import type { Filtro } from '../tipos.ts';

const OPCIONES = [
  { valor: 'todos', texto: 'Todos' },
  { valor: 'por-leer', texto: 'Por leer' },
  { valor: 'leyendo', texto: 'Leyendo' },
  { valor: 'leido', texto: 'Leídos' },
] as const;

type Props = { filtro: Filtro; onCambiar: (filtro: Filtro) => void };

export function FiltroEstado({ filtro, onCambiar }: Props) {
  return (
    <div>
      {OPCIONES.map((o) => (
        <button key={o.valor} aria-pressed={filtro === o.valor} onClick={() => onCambiar(o.valor)}>
          {o.texto}
        </button>
      ))}
    </div>
  );
}
