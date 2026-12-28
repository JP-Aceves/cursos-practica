import Link from 'next/link'
import './globals.css'

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="es">
      <body>
        <nav className="flex gap-4 border-b p-4">
          <Link href="/">Inicio</Link>
          <Link href="/libros">Libros</Link>
          <Link href="/ajustes">Ajustes</Link>
        </nav>
        {children}
      </body>
    </html>
  )
}
