import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'
import { Inter } from 'next/font/google'
import { getUsuario } from '@/lib/dal'
import { almacen } from '@/lib/almacen'
import { salir } from '@/lib/acciones'
import './globals.css'

const texto = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: { default: 'Club de lectura', template: '%s · Club de lectura' },
  description: 'Libros y reseñas del club',
}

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
    <html lang="es" className={texto.className}>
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
