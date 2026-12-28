import { z } from 'zod';
import { problemas } from './errores.ts';
import type { PosicionDeCursor } from './almacen.ts';

const Cursor = z.object({ fecha: z.iso.datetime(), id: z.int().positive() });

// El cursor es opaco para el cliente: base64url de un JSON con la posición del último evento visto.
export function crearCursor(posicion: { fecha: Date; id: number }): string {
  return Buffer.from(JSON.stringify({ fecha: posicion.fecha.toISOString(), id: posicion.id })).toString('base64url');
}

export function leerCursor(texto: string): PosicionDeCursor {
  try {
    return Cursor.parse(JSON.parse(Buffer.from(texto, 'base64url').toString()));
  } catch {
    throw problemas.validacion([{ parameter: 'cursor', detail: 'Cursor no válido' }]);
  }
}
