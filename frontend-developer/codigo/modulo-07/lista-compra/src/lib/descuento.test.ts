import { afterEach, describe, it, expect, vi } from 'vitest'
import { totalConDescuento } from './descuento'
import { buscarDescuento } from './api'

vi.mock('./api')

describe('totalConDescuento', () => {
  it('resta el porcentaje que devuelve la API', async () => {
    vi.mocked(buscarDescuento).mockResolvedValue(10)
    const total = await totalConDescuento([{ precioCentimos: 500, cantidad: 2 }], 'OTONO')
    expect(total).toBe(900)
    expect(buscarDescuento).toHaveBeenCalledWith('OTONO')
  })

  afterEach(() => {
    vi.mocked(buscarDescuento).mockReset()
  })
})
