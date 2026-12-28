// Provisional hasta la clase 04: no hay login, así que devuelve siempre a la misma persona.
export async function getUsuario() {
  return { id: 'u-demo', nombre: 'Lectora de prueba' }
}
