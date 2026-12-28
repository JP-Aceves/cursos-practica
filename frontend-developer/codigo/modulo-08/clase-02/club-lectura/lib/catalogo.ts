import { cache } from 'react'
import { almacen } from './almacen'
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))

export async function getLibros() {
  await espera(1500)
  return almacen.libros.todos()
}

export const getLibro = cache(async (id: string) => {
  await espera(300)
  return almacen.libros.buscar(id)
})

export async function getResenas(libroId: string) {
  await espera(1000)
  return almacen.resenas.deLibro(libroId)
}
