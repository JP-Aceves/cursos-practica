import 'server-only'
import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'

const secreto = process.env.SESSION_SECRET
if (!secreto) throw new Error('Falta SESSION_SECRET')
const clave = new TextEncoder().encode(secreto)

export async function crearSesion(userId: string, rol: string) {
  const expira = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  const token = await new SignJWT({ userId, rol })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expira)
    .sign(clave)
  const jar = await cookies()
  jar.set('sesion', token, { httpOnly: true, secure: true, sameSite: 'lax', expires: expira, path: '/' })
}

export async function borrarSesion() {
  ;(await cookies()).delete('sesion')
}

export async function verificarToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, clave, { algorithms: ['HS256'] })
    if (typeof payload.userId !== 'string' || typeof payload.rol !== 'string') return null
    return { userId: payload.userId, rol: payload.rol }
  } catch {
    return null
  }
}
