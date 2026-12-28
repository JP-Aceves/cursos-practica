export type EstadoSugerencia = 'nueva' | 'planificada' | 'descartada';

export type Sugerencia = {
  id: string;
  titulo: string;
  votos: number;
  estado: EstadoSugerencia;
  etiquetas: string[];
};

// Con `readonly`, el compilador impide `sort`, `push` y cualquier otro método que mute.
export function ordenarPorVotos(lista: readonly Sugerencia[]): Sugerencia[] {
  return lista.toSorted((a, b) => b.votos - a.votos || a.titulo.localeCompare(b.titulo, 'es'));
}

export function agruparPorEstado(
  lista: readonly Sugerencia[],
): Map<EstadoSugerencia, Sugerencia[]> {
  return Map.groupBy(lista, (sugerencia) => sugerencia.estado);
}

// Un borrador que se puede editar sin tocar la sugerencia original, etiquetas incluidas.
export function crearBorrador(sugerencia: Sugerencia): Sugerencia {
  return structuredClone(sugerencia);
}
