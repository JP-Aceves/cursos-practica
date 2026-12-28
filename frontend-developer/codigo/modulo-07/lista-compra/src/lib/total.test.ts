import { describe, it, expect } from 'vitest'
import { calcularTotal } from './total'

describe('calcularTotal', () => {
  it('suma precio por cantidad de cada línea', () => {
    const lineas = [
      { precioCentimos: 250, cantidad: 2 },
      { precioCentimos: 100, cantidad: 3 },
    ] // preparar
    const total = calcularTotal(lineas) // actuar
    expect(total).toBe(800) // comprobar
  })

  it('devuelve 0 con la lista vacía', () => {
    expect(calcularTotal([])).toBe(0)
  })
})
