import { useEffect, useState } from 'react'
import { TarjetaCurso } from './TarjetaCurso'

type Curso = { id: number; titulo: string; horas: number }

export function ListaCursos() {
  const [cursos, setCursos] = useState<Curso[]>([])

  useEffect(() => {
    async function cargar() {
      const respuesta = await fetch('/api/cursos')
      setCursos((await respuesta.json()) as Curso[])
    }
    void cargar()
  }, [])

  return (
    <section aria-label="Cursos">
      {cursos.map((c) => (
        <TarjetaCurso key={c.id} titulo={c.titulo} horas={c.horas} />
      ))}
    </section>
  )
}
