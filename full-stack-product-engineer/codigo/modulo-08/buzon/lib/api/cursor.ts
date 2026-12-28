import * as z from 'zod';

// Posición del último elemento de una página: se ordena por (creada, id) de más nuevo a más viejo.
export type Posicion = { creada: string; id: string };

const Contenido = z.object({
  c: z.iso.datetime({ offset: true }),
  i: z.uuid(),
});

export function codificarCursor(posicion: Posicion): string {
  return Buffer.from(JSON.stringify({ c: posicion.creada, i: posicion.id })).toString('base64url');
}

// Un cursor que no se puede leer no es un error de la base: es una petición mal hecha.
export function decodificarCursor(texto: string): Posicion | null {
  try {
    const contenido = Contenido.safeParse(JSON.parse(Buffer.from(texto, 'base64url').toString('utf8')));
    return contenido.success ? { creada: contenido.data.c, id: contenido.data.i } : null;
  } catch {
    return null;
  }
}
