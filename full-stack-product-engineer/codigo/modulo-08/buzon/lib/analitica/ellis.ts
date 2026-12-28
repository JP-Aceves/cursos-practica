// La encuesta de Sean Ellis: «¿cómo te sentirías si ya no pudieras usar el producto?».
export type Respuesta = 'muy-decepcionado' | 'algo-decepcionado' | 'nada-decepcionado';

// Superhuman cita unas 40 respuestas como mínimo para un resultado orientativo.
export const MINIMO_ORIENTATIVO = 40;
export const UMBRAL = 40; // por ciento de «muy decepcionado»

export type Resultado = { total: number; muy: number; porcentaje: number; orientativo: boolean; superaUmbral: boolean };

export function puntuacionEllis(respuestas: readonly Respuesta[]): Resultado {
  if (respuestas.length === 0) throw new RangeError('Sin respuestas no hay porcentaje');
  const muy = respuestas.filter((r) => r === 'muy-decepcionado').length;
  const porcentaje = (100 * muy) / respuestas.length;
  return {
    total: respuestas.length,
    muy,
    porcentaje,
    orientativo: respuestas.length >= MINIMO_ORIENTATIVO,
    // Con menos de 40 respuestas el porcentaje se enseña, pero no cuenta como señal.
    superaUmbral: respuestas.length >= MINIMO_ORIENTATIVO && porcentaje >= UMBRAL,
  };
}
