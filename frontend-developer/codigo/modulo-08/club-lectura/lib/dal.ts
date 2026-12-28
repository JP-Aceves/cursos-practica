import 'server-only'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { almacen } from './almacen'
import { verificarToken } from './sesion'

export const getUsuario = cache(async () => {
  const token = (await cookies()).get('sesion')?.value
  const datos = token ? await verificarToken(token) : null
  return datos ? { id: datos.userId, rol: datos.rol } : null
})

export async function puedeBorrar(resenaId: string) {
  const usuario = await getUsuario()
  const resena = await almacen.resenas.buscar(resenaId)
  return Boolean(usuario && resena && resena.autorId === usuario.id)
}
