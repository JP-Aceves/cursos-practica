'use client'

import { useState } from 'react'

export function Filtro() {
  const [texto, setTexto] = useState('')
  return (
    <label className="block">
      Filtrar por título
      <input className="ml-2 border px-2" value={texto} onChange={(e) => setTexto(e.target.value)} />
    </label>
  )
}
