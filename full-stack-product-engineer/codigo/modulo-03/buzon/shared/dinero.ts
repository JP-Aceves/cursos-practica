// Importes en céntimos enteros. Solo se divide entre 100 al mostrar.
const formatoEuros = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
});

export function sumarCentimos(importes: readonly number[]): number {
  return importes.reduce((total, importe) => total + importe, 0);
}

// El porcentaje se aplica sobre enteros y se redondea una sola vez, al final.
export function aplicarPorcentaje(centimos: number, porcentaje: number): number {
  return Math.round((centimos * porcentaje) / 100);
}

export function formatearEuros(centimos: number): string {
  return formatoEuros.format(centimos / 100);
}
