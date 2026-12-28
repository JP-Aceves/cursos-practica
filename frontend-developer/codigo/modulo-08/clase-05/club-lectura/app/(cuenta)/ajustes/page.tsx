import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { getUsuario } from '@/lib/dal'
import { almacen } from '@/lib/almacen'

async function DatosDeCuenta() {
  const usuario = await getUsuario()
  if (!usuario) redirect('/entrar')
  const persona = await almacen.usuarios.porId(usuario.id)
  return <p>{persona?.nombre}: {persona?.email}</p>
}

export default function Ajustes() {
  return (
    <main className="p-4">
      <h1 className="text-2xl font-semibold">Ajustes</h1>
      <Suspense fallback={<p>Cargando…</p>}>
        <DatosDeCuenta />
      </Suspense>
    </main>
  )
}
