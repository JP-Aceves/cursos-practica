import { useState, type FormEvent } from 'react'
import { campo } from '../lib/formulario'

type Props = { onEntrar: (usuario: string) => void }

export function Login({ onEntrar }: Props) {
  const [error, setError] = useState('')

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const datos = new FormData(e.currentTarget)
    const usuario = campo(datos, 'usuario')
    const clave = campo(datos, 'clave')
    if (usuario === 'ana' && clave === 'cesta-2026') onEntrar(usuario)
    else setError('Usuario o clave incorrectos')
  }

  return (
    <form onSubmit={enviar} aria-labelledby="titulo-login">
      <h2 id="titulo-login">Entrar</h2>
      <label>
        Usuario
        <input name="usuario" autoComplete="username" />
      </label>
      <label>
        Clave
        <input name="clave" type="password" autoComplete="current-password" />
      </label>
      <button type="submit">Entrar</button>
      {error && <p role="alert">{error}</p>}
    </form>
  )
}
