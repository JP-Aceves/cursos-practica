import { it, expect } from 'vitest'
import { render } from 'vitest-browser-react'
import { page } from 'vitest/browser'
import { BotonFavorito } from './BotonFavorito'

it('se pinta como botón conmutador', async () => {
  await render(<BotonFavorito activo onCambiar={() => {}} />)
  await expect.element(page.getByRole('button', { name: 'Favorito' })).toHaveAttribute('aria-pressed', 'true')
})
