import { createHash } from 'node:crypto';

// Una huella fuerte de la representación: cambia si cambia cualquier campo.
export function etagDe(valor: unknown): string {
  const huella = createHash('sha256').update(JSON.stringify(valor));
  return '"' + huella.digest('hex').slice(0, 16) + '"';
}

// If-Match compara en modo fuerte: un ETag débil nunca coincide.
export function coincideIfMatch(
  cabecera: string | undefined,
  etagActual: string,
): boolean {
  if (cabecera === undefined || cabecera.trim() === '*') return true;
  const etiquetas = cabecera.split(',').map((e) => e.trim());
  return etiquetas.includes(etagActual);
}
