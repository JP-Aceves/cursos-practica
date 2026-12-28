export type Linea = { precioCentimos: number; cantidad: number }

export function calcularTotal(lineas: Linea[]): number {
  return lineas.reduce((suma, l) => suma + l.precioCentimos * l.cantidad, 0)
}
