import * as z from 'zod';
import { Clasificacion, NuevaSugerencia, Sugerencia } from './sugerencias.ts';

// El contrato de la API pública no es la fila de la base: es lo que prometes a terceros.
export const SugerenciaPublica = Sugerencia.pick({
  id: true,
  titulo: true,
  etiquetas: true,
  estado: true,
  votos: true,
}).extend({
  creada: z.iso.datetime(),
  origen: z.enum(['web', 'api', 'formulario']),
  clasificacion: Clasificacion.nullable(),
});

export const CrearSugerenciaApi = z.strictObject(NuevaSugerencia.shape);

export const ParametrosListado = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().min(1).max(200).optional(),
});

export const PaginaSugerencias = z.object({
  items: z.array(SugerenciaPublica),
  nextCursor: z.string().nullable(),
});

export type SugerenciaPublica = z.infer<typeof SugerenciaPublica>;
export type PaginaSugerencias = z.infer<typeof PaginaSugerencias>;
