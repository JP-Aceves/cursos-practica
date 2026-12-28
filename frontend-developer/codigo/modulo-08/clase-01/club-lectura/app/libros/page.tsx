import Link from 'next/link'
import { almacen } from '@/lib/almacen'

export default async function Libros() {
  const libros = await almacen.libros.todos()
  return (
    <main>
      <h1 className="text-2xl font-semibold">Catálogo</h1>
      <ul>
        {libros.map((l) => (
          <li key={l.id}>
            <Link href={`/libros/${l.id}`}>{l.titulo}</Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
