import { buscarDescuento } from './api'
import { calcularTotal, type Linea } from './total'

export async function totalConDescuento(lineas: Linea[], codigo: string): Promise<number> {
  const porcentaje = await buscarDescuento(codigo)
  return Math.round((calcularTotal(lineas) * (100 - porcentaje)) / 100)
}
