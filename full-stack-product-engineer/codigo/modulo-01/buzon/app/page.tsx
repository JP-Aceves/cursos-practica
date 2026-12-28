import { formatearEuros } from '../shared/dinero.ts';
import { formatearFecha } from '../shared/fechas.ts';
import { ordenarPorVotos, type Sugerencia } from '../shared/sugerencias.ts';

const sugerencias: Sugerencia[] = [
  { id: 'a', titulo: 'Modo oscuro', votos: 4, estado: 'nueva', etiquetas: [] },
  { id: 'b', titulo: 'Exportar a CSV', votos: 9, estado: 'planificada', etiquetas: [] },
];

export default function Home() {
  return (
    <main>
      <h1>Buzón de sugerencias</h1>
      <p>Plan Pro: {formatearEuros(1999)} al mes. Última revisión: {formatearFecha(new Date('2026-11-22'))}.</p>
      <ol>
        {ordenarPorVotos(sugerencias).map((s) => (
          <li key={s.id}>
            {s.votos} · {s.titulo}
          </li>
        ))}
      </ol>
    </main>
  );
}
