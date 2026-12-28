import type { Tables } from './database.types.ts';
import { Sugerencia } from './sugerencias.ts';

type FilaConVotos = Tables<'sugerencias_con_votos'>;

// La base entrega `string` y `number | null`: el esquema los convierte en el tipo del producto.
// Si una fila no cumple, falla aquí y no tres pantallas más allá.
export function filaASugerencia(fila: FilaConVotos): Sugerencia {
  return Sugerencia.parse({
    id: fila.id,
    titulo: fila.titulo,
    votos: fila.votos ?? 0,
    estado: fila.estado,
    etiquetas: fila.etiquetas,
  });
}
