import { createHash } from 'node:crypto';

// Una huella fuerte de la representación: cambia si cambia cualquier campo.
export function etagDe(valor: unknown): string {
  return '"' + createHash('sha256').update(JSON.stringify(valor)).digest('hex').slice(0, 16) + '"';
}

// If-Match compara en modo fuerte: un ETag débil (W/"...") nunca coincide.
export function coincideIfMatch(cabecera: string | undefined, etagActual: string): boolean {
  if (cabecera === undefined) return true;
  if (cabecera.trim() === '*') return true;
  return cabecera.split(',').some((etiqueta) => etiqueta.trim() === etagActual);
}
