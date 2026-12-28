import { afterAll, afterEach, beforeAll, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw/http'
import { setupServer } from 'msw/node'
import { ListaProductos } from './ListaProductos'

const servidor = setupServer(
  http.get('/api/productos', () => HttpResponse.json([{ id: 1, nombre: 'Pan' }])),
)

beforeAll(() => servidor.listen({ onUnhandledFrame: 'error' }))
afterEach(() => servidor.resetHandlers())
afterAll(() => servidor.close())

it('muestra los productos que devuelve la API', async () => {
  render(<ListaProductos />)
  expect(await screen.findByText('Pan')).toBeInTheDocument()
})
