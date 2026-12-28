import { useState, type ReactNode } from 'react'

type Props = { titulo: string; children: ReactNode }

export function Detalles({ titulo, children }: Props) {
  const [abierto, setAbierto] = useState(false)
  return (
    <section>
      <button type="button" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>
        {titulo}
      </button>
      {abierto && <div>{children}</div>}
    </section>
  )
}
