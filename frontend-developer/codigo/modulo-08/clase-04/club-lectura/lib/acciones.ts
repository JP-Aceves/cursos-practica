'use server'

import { z } from 'zod'
import { updateTag } from 'next/cache'
import { redirect } from 'next/navigation'
import { getUsuario, puedeBorrar } from './dal'
import { almacen } from './almacen'
import { verificar } from './contrasenas'
import { borrarSesion, crearSesion } from './sesion'

const Resena = z.object({
  libroId: z.uuid(),
  texto: z.string().trim().min(10).max(1000),
})
const Entrada = z.object({ email: z.email(), clave: z.string().min(1).max(200) })
const HASH_DE_RELLENO =
  '$argon2id$v=19$m=65536,t=3,p=4$6AH6r/2bmL6o7uhsw265Ow$sElbTGnFZwHOUciPYvOcp3BP6i7AFQ0FVvAQR38fXCI'

export type Estado = { error?: string; ok?: boolean; email?: string }

export async function crearResena(_previo: Estado, form: FormData): Promise<Estado> {
  const usuario = await getUsuario()
  if (!usuario) return { error: 'Inicia sesión para opinar.' }
  const r = Resena.safeParse({ libroId: form.get('libroId'), texto: form.get('texto') })
  if (!r.success) return { error: 'La reseña debe tener entre 10 y 1000 caracteres.' }
  const autor = await almacen.usuarios.porId(usuario.id)
  if (!autor) return { error: 'Inicia sesión para opinar.' }
  await almacen.resenas.crear({ ...r.data, autorId: autor.id, autorNombre: autor.nombre })
  updateTag(`resenas-${r.data.libroId}`)
  return { ok: true }
}

export async function borrarResena(form: FormData) {
  const id = z.uuid().parse(form.get('resenaId'))
  if (!(await puedeBorrar(id))) throw new Error('No autorizado')
  const resena = await almacen.resenas.buscar(id)
  await almacen.resenas.borrar(id)
  if (resena) updateTag(`resenas-${resena.libroId}`)
}

export async function entrar(_previo: Estado, form: FormData): Promise<Estado> {
  const email = String(form.get('email') ?? '')
  const datos = Entrada.safeParse({ email, clave: form.get('clave') })
  if (!datos.success) return { error: 'Escribe tu correo y tu contraseña.', email }
  const usuario = await almacen.usuarios.porEmail(datos.data.email)
  // Con o sin usuario se calcula un hash: así el tiempo no delata qué correos existen.
  const valida = await verificar(datos.data.clave, usuario?.passwordHash ?? HASH_DE_RELLENO)
  if (!usuario || !valida) return { error: 'Correo o contraseña incorrectos.', email }
  await crearSesion(usuario.id, usuario.rol)
  redirect('/libros')
}

export async function salir() {
  await borrarSesion()
  redirect('/')
}
