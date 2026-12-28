'use client'

import { useActionState } from 'react'
import { crearResena, type Estado } from '@/lib/acciones'

export function FormResena({ libroId }: { libroId: string }) {
  const [estado, accion, pendiente] = useActionState<Estado, FormData>(crearResena, {})
  return (
    <form action={accion} className="mt-4 space-y-2">
      <input type="hidden" name="libroId" value={libroId} />
      <label htmlFor="texto" className="block">Tu reseña</label>
      <textarea id="texto" name="texto" required minLength={10} className="block w-full border p-2" />
      <button disabled={pendiente} className="border px-3 py-1">
        {pendiente ? 'Enviando…' : 'Publicar'}
      </button>
      <p aria-live="polite">{estado.error ?? (estado.ok ? 'Publicada.' : '')}</p>
    </form>
  )
}
