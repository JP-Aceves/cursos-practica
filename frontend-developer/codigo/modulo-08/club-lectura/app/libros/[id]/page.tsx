import type { Metadata } from 'next'
import { Suspense } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { almacen } from '@/lib/almacen'
import { borrarResena } from '@/lib/acciones'
import { getLibro, getResenas } from '@/lib/catalogo'
import { getUsuario, puedeBorrar } from '@/lib/dal'
import { FormResena } from './form-resena'
import { Plegable } from './plegable'

const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })

async function Sinopsis({ id }: { id: string }) {
  const libro = await getLibro(id)
  return <p>{libro?.sinopsis}</p>
}

async function Borrar({ resenaId }: { resenaId: string }) {
  if (!(await puedeBorrar(resenaId))) return null
  return (
    <form action={borrarResena} className="inline">
      <input type="hidden" name="resenaId" value={resenaId} />
      <button className="underline">Borrar</button>
    </form>
  )
}

async function Formulario({ libroId }: { libroId: string }) {
  const usuario = await getUsuario()
  if (!usuario) return <p><Link href="/entrar">Entra</Link> para escribir una reseña.</p>
  return <FormResena libroId={libroId} />
}

export async function generateMetadata(props: PageProps<'/libros/[id]'>): Promise<Metadata> {
  const { id } = await props.params
  const libro = await getLibro(id)
  return { title: libro?.titulo ?? 'Libro no encontrado', description: libro?.sinopsis }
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
      <Image src={libro.portada} alt={`Portada de ${libro.titulo}`} width={240} height={360} />
      <p>Edición del club: {euros.format(libro.precioCents / 100)}</p>
      <Plegable titulo="la sinopsis">
        <Sinopsis id={id} />
      </Plegable>
      <h2 className="mt-4 text-xl font-semibold">Reseñas</h2>
      <ul>
        {resenas.map((r) => (
          <li key={r.id}>
            {r.texto} ({r.autorNombre}){' '}
            <Suspense fallback={null}>
              <Borrar resenaId={r.id} />
            </Suspense>
          </li>
        ))}
      </ul>
      <Suspense fallback={<p>Cargando…</p>}>
        <Formulario libroId={id} />
      </Suspense>
    </article>
  )
}
