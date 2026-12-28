import { it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { BotonFavoritoFalso } from './BotonFavoritoFalso'

it('se encuentra como botón', () => {
  render(<BotonFavoritoFalso activo={false} onCambiar={() => {}} />)
  expect(screen.getByRole('button', { name: 'Favorito' })).toBeInTheDocument()
})
