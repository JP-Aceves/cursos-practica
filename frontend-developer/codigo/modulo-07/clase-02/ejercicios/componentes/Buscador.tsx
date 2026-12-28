import { useState, type FormEvent } from 'react'

type Props = { onBuscar: (texto: string) => void }

export function Buscador({ onBuscar }: Props) {
  const [texto, setTexto] = useState('')

  function enviar(e: FormEvent) {
    e.preventDefault()
    onBuscar(texto)
  }

  return (
    <form role="search" onSubmit={enviar}>
      <label>
        Buscar curso
        <input value={texto} onChange={(e) => setTexto(e.target.value)} />
      </label>
      <button type="submit">Buscar</button>
    </form>
  )
}
