import { formatearEuros, aplicarPorcentaje } from '../shared/dinero.ts';
import { ordenarPorVotos, type Sugerencia } from '../shared/sugerencias.ts';

const lista: Sugerencia[] = [
  { id: 'a', titulo: 'Modo oscuro', votos: 4, estado: 'nueva', etiquetas: [] },
  { id: 'b', titulo: 'Exportar a CSV', votos: 9, estado: 'planificada', etiquetas: [] },
];

console.log(ordenarPorVotos(lista).map((s) => `${s.votos} ${s.titulo}`));
console.log(formatearEuros(aplicarPorcentaje(1999, 21)));
