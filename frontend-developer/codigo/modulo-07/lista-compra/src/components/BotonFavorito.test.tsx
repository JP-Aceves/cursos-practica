import { it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BotonFavorito } from './BotonFavorito'

it('avisa al padre al pulsar y expone su estado', async () => {
  const user = userEvent.setup()
  const onCambiar = vi.fn()
  render(<BotonFavorito activo={false} onCambiar={onCambiar} />)

  const boton = screen.getByRole('button', { name: 'Favorito' })
  expect(boton).toHaveAttribute('aria-pressed', 'false')

  await user.click(boton)
  expect(onCambiar).toHaveBeenCalledTimes(1)
})
