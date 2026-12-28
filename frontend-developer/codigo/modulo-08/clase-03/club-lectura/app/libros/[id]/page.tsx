import { notFound } from 'next/navigation'
import { almacen } from '@/lib/almacen'
import { getLibro, getResenas } from '@/lib/catalogo'
import { FormResena } from './form-resena'
import { Plegable } from './plegable'

async function Sinopsis({ id }: { id: string }) {
  const libro = await getLibro(id)
  return <p>{libro?.sinopsis}</p>
}

export async function generateStaticParams() {
  const libros = await almacen.libros.todos()
  return libros.map((l) => ({ id: l.id }))
}

export default async function Ficha(props: PageProps<'/libros/[id]'>) {
  const { id } = await props.params
  const [libro, resenas] = await Promise.all([getLibro(id), getResenas(id)])
  if (!libro) notFound()
  return (
    <article>
      <h1 className="text-2xl font-semibold">{libro.titulo}</h1>
      <p>{libro.autor}</p>
      <Plegable titulo="la sinopsis">
        <Sinopsis id={id} />
      </Plegable>
      <h2 className="mt-4 text-xl font-semibold">Reseñas</h2>
      <ul>
        {resenas.map((r) => (
          <li key={r.id}>{r.texto} ({r.autorNombre})</li>
        ))}
      </ul>
      <FormResena libroId={id} />
    </article>
  )
}
