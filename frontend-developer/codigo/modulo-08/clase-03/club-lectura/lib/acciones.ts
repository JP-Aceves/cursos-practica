'use server'

import { z } from 'zod'
import { updateTag } from 'next/cache'
import { getUsuario } from './dal'
import { almacen } from './almacen'

const Resena = z.object({
  libroId: z.uuid(),
  texto: z.string().trim().min(10).max(1000),
})

export type Estado = { error?: string; ok?: boolean }

export async function crearResena(_previo: Estado, form: FormData): Promise<Estado> {
  const usuario = await getUsuario()
  if (!usuario) return { error: 'Inicia sesión para opinar.' }
  const r = Resena.safeParse({ libroId: form.get('libroId'), texto: form.get('texto') })
  if (!r.success) return { error: 'La reseña debe tener entre 10 y 1000 caracteres.' }
  await almacen.resenas.crear({ ...r.data, autorId: usuario.id, autorNombre: usuario.nombre })
  updateTag(`resenas-${r.data.libroId}`)
  return { ok: true }
}
