export function campo(datos: FormData, nombre: string): string {
  const valor = datos.get(nombre)
  return typeof valor === 'string' ? valor : ''
}
