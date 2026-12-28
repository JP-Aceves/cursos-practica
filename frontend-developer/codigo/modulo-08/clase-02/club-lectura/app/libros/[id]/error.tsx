'use client'

export default function ErrorFicha({ retry }: { retry: () => void }) {
  return (
    <div role="alert">
      <p>No se han podido cargar los datos del libro.</p>
      <button onClick={() => retry()} className="border px-3 py-1">Reintentar</button>
    </div>
  )
}
