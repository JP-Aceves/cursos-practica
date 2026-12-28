// Una fecha se muestra siempre con su zona horaria: la del producto, no la del servidor.
const ZONA_DEL_PRODUCTO = 'Europe/Madrid';

const formatoFecha = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'long',
  timeZone: ZONA_DEL_PRODUCTO,
});

export function formatearFecha(fecha: Date): string {
  return formatoFecha.format(fecha);
}
