import { useEffect, useState } from 'react'

type Producto = { id: number; nombre: string }

export function ListaProductos() {
  const [productos, setProductos] = useState<Producto[]>([])

  useEffect(() => {
    let vigente = true
    async function cargar() {
      const respuesta = await fetch('/api/productos')
      const datos = (await respuesta.json()) as Producto[]
      if (vigente) setProductos(datos)
    }
    void cargar()
    return () => {
      vigente = false
    }
  }, [])

  return (
    <ul aria-label="Productos del catálogo">
      {productos.map((p) => (
        <li key={p.id}>{p.nombre}</li>
      ))}
    </ul>
  )
}
