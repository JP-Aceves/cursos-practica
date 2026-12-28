type Props = { titulo: string; horas: number }

export function TarjetaCurso({ titulo, horas }: Props) {
  return (
    <article aria-label={titulo}>
      <h3>{titulo}</h3>
      <p>{horas} horas</p>
    </article>
  )
}
