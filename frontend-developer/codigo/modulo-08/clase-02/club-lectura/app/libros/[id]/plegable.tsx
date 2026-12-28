'use client'

import { useState } from 'react'

export function Plegable({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <section>
      <button className="underline" onClick={() => setAbierto(!abierto)}>
        {abierto ? 'Ocultar' : 'Mostrar'} {titulo}
      </button>
      {abierto && children}
    </section>
  )
}
