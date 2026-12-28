import * as z from 'zod';

export const EstadoSugerencia = z.enum(['nueva', 'planificada', 'descartada']);

export const Sugerencia = z.object({
  id: z.string().min(1),
  titulo: z
    .string()
    .trim()
    .min(3, 'El título necesita al menos 3 caracteres')
    .max(120, 'El título admite como máximo 120 caracteres'),
  votos: z.number().int().min(0),
  estado: EstadoSugerencia,
  etiquetas: z.array(z.string().min(1)).max(5, 'Como máximo 5 etiquetas'),
});

// Número de página de la lista: lo que llegue en la URL que no sea un entero útil, es la 1.
export const NumeroDePagina = z.coerce.number().int().min(1).max(1000).catch(1);

// Módulo 05: lo que decide el modelo de lenguaje sobre una sugerencia. Lo valida el parser
// de la salida estructurada y lo guarda el trabajo en segundo plano.
export const Clasificacion = z.object({
  categoria: z.enum(['funcionalidad', 'error', 'rendimiento', 'diseno', 'otro']),
  urgencia: z.number().int().min(1).max(3).describe('1 baja, 2 media, 3 urgente'),
  resumen: z.string().min(1).max(200),
});

// Lo que envía el formulario y lo que valida el servidor: dos campos del mismo esquema.
export const NuevaSugerencia = Sugerencia.pick({ titulo: true, etiquetas: true });

export type EstadoSugerencia = z.infer<typeof EstadoSugerencia>;
export type Sugerencia = z.infer<typeof Sugerencia>;
export type NuevaSugerencia = z.infer<typeof NuevaSugerencia>;
export type Clasificacion = z.infer<typeof Clasificacion>;

// Con `readonly`, el compilador impide `sort`, `push` y cualquier otro método que mute.
export function ordenarPorVotos(lista: readonly Sugerencia[]): Sugerencia[] {
  return lista.toSorted((a, b) => b.votos - a.votos || a.titulo.localeCompare(b.titulo, 'es'));
}

export function agruparPorEstado(
  lista: readonly Sugerencia[],
): Map<EstadoSugerencia, Sugerencia[]> {
  return Map.groupBy(lista, (sugerencia) => sugerencia.estado);
}

// Un borrador que se puede editar sin tocar la sugerencia original, etiquetas incluidas.
export function crearBorrador(sugerencia: Sugerencia): Sugerencia {
  return structuredClone(sugerencia);
}
