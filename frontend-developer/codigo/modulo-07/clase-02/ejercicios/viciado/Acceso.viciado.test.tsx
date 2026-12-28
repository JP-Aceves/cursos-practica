import { it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { Acceso } from './Acceso'

afterEach(() => cleanup())

it('deja entrar con correo y clave', async () => {
  const onEntrar = vi.fn()
  const { container } = render(<Acceso onEntrar={onEntrar} />)
  const wrapper = container.firstChild as HTMLElement

  const boton = screen.getByTestId('entrar') as HTMLButtonElement
  expect(boton.disabled).toBe(true)

  fireEvent.change(screen.getByTestId('correo'), { target: { value: 'ana@example.com' } })
  fireEvent.change(screen.getByTestId('clave'), { target: { value: 'cesta-2026' } })
  fireEvent.click(boton)

  await waitFor(() => {})
  expect(onEntrar).toHaveBeenCalledWith('ana@example.com')
  expect(screen.queryByTestId('entrar')).toBeTruthy()
  expect(wrapper).toBeTruthy()
})
