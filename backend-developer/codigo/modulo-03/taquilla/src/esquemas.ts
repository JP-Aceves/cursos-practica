import { z } from 'zod';
import { ESTADOS } from './almacen.ts';

// Los mensajes que no se escriben a mano salen en castellano.
z.config(z.locales.es());

const texto = z
  .string('Obligatorio: debe ser un texto')
  .trim()
  .min(1, 'No puede estar vacío')
  .max(120, 'Máximo 120 caracteres');

const entero = z.int('Obligatorio: debe ser un entero');

// strictObject rechaza los campos que el contrato no conoce.
export const DatosDeEvento = z.strictObject({
  nombre: texto,
  lugar: texto,
  fecha: z.iso.datetime('Debe ser una fecha ISO 8601 acabada en Z'),
  aforo: entero.min(1, 'Mínimo 1').max(100_000, 'Máximo 100000'),
  precioCentimos: entero.min(0, 'No puede ser negativo'),
  estado: z
    .enum(ESTADOS, 'Debe ser publicado o cancelado')
    .default('publicado'),
});
export type DatosDeEvento = z.infer<typeof DatosDeEvento>;

export const NuevaCompra = z.strictObject({
  eventoId: entero.positive('Debe ser positivo'),
  cantidad: entero.min(1, 'Mínimo 1').max(10, 'Máximo 10 por compra'),
  email: z.email('No es un correo válido'),
});
export type NuevaCompra = z.infer<typeof NuevaCompra>;

// En la URL todo es texto: coerce lo convierte antes de comprobar.
export const ParametrosDeLista = z.object({
  limit: z.coerce
    .number('Debe ser un número')
    .int('Debe ser un entero')
    .min(1, 'Mínimo 1')
    .max(100, 'Máximo 100')
    .default(20),
  cursor: z.string().optional(),
});
