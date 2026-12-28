import { it, expect, vi } from 'vitest'
import { aCentimos } from './precio'

it('convierte euros con coma en céntimos', () => {
  expect(aCentimos('12,50')).toBe(1250)
})

it('avisa por consola y da 0 con un texto que no es un precio', () => {
  const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {})
  expect(aCentimos('doce')).toBe(0)
  expect(aviso).toHaveBeenCalledWith('Precio no válido: «doce»')
  aviso.mockRestore()
})
