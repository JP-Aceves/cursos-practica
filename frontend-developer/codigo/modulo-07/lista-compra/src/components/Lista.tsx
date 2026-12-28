import { useState, type FormEvent } from 'react'
import { campo } from '../lib/formulario'
import { calcularTotal } from '../lib/total'

type Item = { id: number; nombre: string; precioCentimos: number; cantidad: number }

const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })

type Props = { usuario: string; onSalir: () => void }

export function Lista({ usuario, onSalir }: Props) {
  const [items, setItems] = useState<Item[]>([
    { id: 1, nombre: 'Pan', precioCentimos: 120, cantidad: 2 },
  ])

  function anadir(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formulario = e.currentTarget
    const nombre = campo(new FormData(formulario), 'producto').trim()
    if (nombre === '') return
    setItems((actuales) => [
      ...actuales,
      { id: Date.now(), nombre, precioCentimos: 100, cantidad: 1 },
    ])
    formulario.reset()
  }

  return (
    <section aria-labelledby="titulo-lista">
      <h2 id="titulo-lista">Hola, {usuario}</h2>
      <form onSubmit={anadir}>
        <label>
          Producto
          <input name="producto" />
        </label>
        <button type="submit">Añadir</button>
      </form>
      <ul aria-label="Tu lista">
        {items.map((item) => (
          <li key={item.id}>
            <span>{item.nombre}</span>
            <span>{euros.format((item.precioCentimos * item.cantidad) / 100)}</span>
            <button type="button" onClick={() => setItems(items.filter((i) => i.id !== item.id))}>
              Borrar {item.nombre}
            </button>
          </li>
        ))}
      </ul>
      <p>Total: {euros.format(calcularTotal(items) / 100)}</p>
      <button type="button" onClick={onSalir}>
        Salir
      </button>
    </section>
  )
}
