// La misma regla, con el if y sus dos salidas en una sola línea.
export function totalConCupon(subtotalCentimos: number, hayCupon: boolean): number {
  return hayCupon && subtotalCentimos >= 3000 ? Math.round(subtotalCentimos * 0.9) : subtotalCentimos;
}
