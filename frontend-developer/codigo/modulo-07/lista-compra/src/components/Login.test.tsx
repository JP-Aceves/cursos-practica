import { it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Login } from './Login'

it('avisa con una clave incorrecta y no deja entrar', async () => {
  const user = userEvent.setup()
  const onEntrar = vi.fn()
  render(<Login onEntrar={onEntrar} />)
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()

  await user.type(screen.getByLabelText('Usuario'), 'ana')
  await user.type(screen.getByLabelText('Clave'), 'mal')
  await user.click(screen.getByRole('button', { name: 'Entrar' }))

  expect(screen.getByRole('alert')).toHaveTextContent('Usuario o clave incorrectos')
  expect(onEntrar).not.toHaveBeenCalled()
})

it('entra con las credenciales de prueba', async () => {
  const user = userEvent.setup()
  const onEntrar = vi.fn()
  render(<Login onEntrar={onEntrar} />)

  await user.type(screen.getByLabelText('Usuario'), 'ana')
  await user.type(screen.getByLabelText('Clave'), 'cesta-2026')
  await user.click(screen.getByRole('button', { name: 'Entrar' }))

  expect(onEntrar).toHaveBeenCalledWith('ana')
})
