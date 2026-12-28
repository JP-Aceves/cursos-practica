import { useOptimistic, useTransition } from 'react';
import { useCambiarLibro } from '../api/useLibros.ts';
import type { EstadoLectura, Libro } from '../tipos.ts';

const OPCIONES = [
  { valor: 'por-leer', texto: 'Por leer' },
  { valor: 'leyendo', texto: 'Leyendo' },
  { valor: 'leido', texto: 'Leído' },
] as const satisfies readonly { valor: EstadoLectura; texto: string }[];

export function SelectorEstado({ libro }: { libro: Libro }) {
  const [pendiente, empezar] = useTransition();
  const [optimista, setOptimista] = useOptimistic(libro.estado);
  const cambiar = useCambiarLibro();

  function elegir(estado: EstadoLectura) {
    empezar(async () => {
      setOptimista(estado);
      await cambiar.mutateAsync({ id: libro.id, cambios: { estado } });
    });
  }

  return (
    <div aria-busy={pendiente}>
      {OPCIONES.map((o) => (
        <button key={o.valor} aria-pressed={optimista === o.valor} onClick={() => elegir(o.valor)}>
          {o.texto}
        </button>
      ))}
    </div>
  );
}
