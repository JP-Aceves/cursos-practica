export async function buscarDescuento(codigo: string): Promise<number> {
  const respuesta = await fetch(`/api/descuentos/${codigo}`)
  if (!respuesta.ok) return 0
  const datos = (await respuesta.json()) as { porcentaje: number }
  return datos.porcentaje
}
