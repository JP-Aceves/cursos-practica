'use client'

import { useActionState } from 'react'
import { entrar, type Estado } from '@/lib/acciones'

export function FormEntrar() {
  const [estado, accion, pendiente] = useActionState<Estado, FormData>(entrar, {})
  return (
    <form action={accion} className="mt-4 max-w-sm space-y-2">
      <label htmlFor="email" className="block">Correo</label>
      <input id="email" name="email" type="email" required autoComplete="username" defaultValue={estado.email} className="block w-full border p-2" />
      <label htmlFor="clave" className="block">Contraseña</label>
      <input id="clave" name="clave" type="password" required autoComplete="current-password" className="block w-full border p-2" />
      <button disabled={pendiente} className="border px-3 py-1">
        {pendiente ? 'Entrando…' : 'Entrar'}
      </button>
      <p role="alert">{estado.error ?? ''}</p>
    </form>
  )
}
