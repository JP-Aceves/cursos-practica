import { almacen } from '@/lib/almacen'
import { Plegable } from './plegable'

async function Sinopsis({ id }: { id: string }) {
  const libro = await almacen.libros.buscar(id)
  return <p>{libro?.sinopsis}</p>
}

export default async function Ficha(props: PageProps<'/libros/[id]'>) {
  const { id } = await props.params
  const libro = await almacen.libros.buscar(id)
  return (
    <article>
      <h1 className="text-2xl font-semibold">{libro?.titulo ?? 'Sin libro'}</h1>
      <p>{libro?.autor}</p>
      <Plegable titulo="la sinopsis">
        <Sinopsis id={id} />
      </Plegable>
    </article>
  )
}
