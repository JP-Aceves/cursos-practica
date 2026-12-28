import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { almacen } from './almacen'
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))

export async function getLibros() {
  'use cache'
  cacheLife('hours')
  cacheTag('libros')
  await espera(1500)
  return almacen.libros.todos()
}

export async function getLibro(id: string) {
  'use cache'
  cacheLife('hours')
  cacheTag('libros')
  await espera(300)
  return almacen.libros.buscar(id)
}

export async function getResenas(libroId: string) {
  'use cache'
  cacheLife('minutes')
  cacheTag(`resenas-${libroId}`)
  await espera(1000)
  const resenas = await almacen.resenas.deLibro(libroId)
  return resenas.map(({ id, texto, autorNombre }) => ({ id, texto, autorNombre })) // DTO
}
