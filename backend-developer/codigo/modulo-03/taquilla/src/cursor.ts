import { z } from 'zod';
import { problemas } from './errores.ts';

const Cursor = z.object({ id: z.int().positive() });

// Opaco para el cliente: base64url de un JSON con el último id.
export function crearCursor(id: number): string {
  return Buffer.from(JSON.stringify({ id })).toString('base64url');
}

export function leerCursor(texto: string): number {
  try {
    const json = Buffer.from(texto, 'base64url').toString();
    return Cursor.parse(JSON.parse(json)).id;
  } catch {
    throw problemas.validacion([
      { parameter: 'cursor', detail: 'Cursor no válido' },
    ]);
  }
}
