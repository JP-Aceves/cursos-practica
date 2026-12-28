import { useState } from 'react'

type Props = { onEntrar: (correo: string) => void }

export function Acceso({ onEntrar }: Props) {
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onEntrar(correo)
      }}
    >
      <label>
        Correo
        <input data-testid="correo" value={correo} onChange={(e) => setCorreo(e.target.value)} />
      </label>
      <label>
        Clave
        <input data-testid="clave" type="password" value={clave} onChange={(e) => setClave(e.target.value)} />
      </label>
      <button type="submit" data-testid="entrar" disabled={correo === '' || clave === ''}>
        Entrar
      </button>
    </form>
  )
}
