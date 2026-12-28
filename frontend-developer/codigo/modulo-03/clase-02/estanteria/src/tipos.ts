import * as z from 'zod';

export const Libro = z.object({
  id: z.string(),
  titulo: z.string(),
  tema: z.string(),
  paginas: z.number().int().positive(),
});
export type Libro = z.infer<typeof Libro>;

export type Carga<T> =
  | { fase: 'inicial' }
  | { fase: 'cargando' }
  | { fase: 'error'; motivo: string }
  | { fase: 'lista'; datos: T };
