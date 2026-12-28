import { Suspense } from 'react'
import Link from 'next/link'
import { cookies } from 'next/headers'
import { getLibros } from '@/lib/catalogo'

async function Aviso() {
  const tieneSesion = (await cookies()).has('sesion') // solo optimista
  return <p>{tieneSesion ? 'Ya puedes escribir reseñas.' : 'Entra para escribir reseñas.'}</p>
}

async function Lista() {
  const libros = await getLibros()
  return (
    <ul>
      {libros.map((l) => (
        <li key={l.id}><Link href={`/libros/${l.id}`}>{l.titulo}</Link></li>
      ))}
    </ul>
  )
}

export default function Libros() {
  return (
    <main>
      <h1 className="text-2xl font-semibold">Catálogo</h1>
      <Suspense fallback={<p>Cargando…</p>}>
        <Aviso />
      </Suspense>
      <Lista />
    </main>
  )
}
