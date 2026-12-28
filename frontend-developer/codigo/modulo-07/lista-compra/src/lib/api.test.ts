import { afterEach, it, expect, vi } from 'vitest'
import { buscarDescuento } from './api'

afterEach(() => vi.unstubAllGlobals())

it('lee el porcentaje de la respuesta', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({ porcentaje: 15 }) }),
  )
  expect(await buscarDescuento('OTONO')).toBe(15)
  expect(fetch).toHaveBeenCalledWith('/api/descuentos/OTONO')
})

it('devuelve 0 si la API responde con error', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }))
  expect(await buscarDescuento('NADA')).toBe(0)
})
