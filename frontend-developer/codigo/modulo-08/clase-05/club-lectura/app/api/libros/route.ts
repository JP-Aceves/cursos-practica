import { getLibros } from '@/lib/catalogo'

export async function GET() {
  const libros = await getLibros()
  return Response.json(
    libros.map(({ id, titulo, autor, precioCents }) => ({ id, titulo, autor, precioCents })),
  )
}
