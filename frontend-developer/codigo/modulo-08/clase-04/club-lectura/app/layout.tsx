import { Suspense } from 'react'
import Link from 'next/link'
import { getUsuario } from '@/lib/dal'
import { almacen } from '@/lib/almacen'
import { salir } from '@/lib/acciones'
import './globals.css'

async function Cuenta() {
  const usuario = await getUsuario()
  if (!usuario) return <Link href="/entrar">Entrar</Link>
  const persona = await almacen.usuarios.porId(usuario.id)
  return (
    <form action={salir} className="flex gap-2">
      <span>{persona?.nombre}</span>
      <button className="underline">Salir</button>
    </form>
  )
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="es">
      <body>
        <nav className="flex gap-4 border-b p-4">
          <Link href="/">Inicio</Link>
          <Link href="/libros">Libros</Link>
          <Link href="/ajustes">Ajustes</Link>
          <Suspense fallback={null}>
            <Cuenta />
          </Suspense>
        </nav>
        {children}
      </body>
    </html>
  )
}
