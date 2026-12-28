import { z } from 'zod';
import { ESTADOS } from './almacen.ts';

// Los mensajes que no escribimos a mano salen en castellano.
z.config(z.locales.es());

// strictObject rechaza los campos que el contrato no conoce.
export const DatosDeEvento = z.strictObject({
  nombre: z.string('Obligatorio: debe ser un texto').trim().min(1, 'No puede estar vacío').max(120, 'Máximo 120 caracteres'),
  lugar: z.string('Obligatorio: debe ser un texto').trim().min(1, 'No puede estar vacío').max(120, 'Máximo 120 caracteres'),
  ciudad: z.string('Obligatorio: debe ser un texto').trim().min(1, 'No puede estar vacío').max(80, 'Máximo 80 caracteres'),
  fecha: z.iso.datetime('Debe ser una fecha ISO 8601 acabada en Z, como 2026-12-05T20:00:00Z'),
  aforo: z.int('Obligatorio: debe ser un entero').min(1, 'Mínimo 1').max(100_000, 'Máximo 100000'),
  precioCentimos: z.int('Obligatorio: debe ser un entero de céntimos').min(0, 'No puede ser negativo'),
  estado: z.enum(ESTADOS, 'Debe ser publicado o cancelado').default('publicado'),
  // Lo variable de cada evento: idiomas, accesibilidad, edad mínima…
  detalles: z.record(z.string(), z.json(), 'Debe ser un objeto JSON').default({}),
});
export type DatosDeEvento = z.infer<typeof DatosDeEvento>;

export const NuevaCompra = z.strictObject({
  eventoId: z.int('Obligatorio: debe ser un entero').positive('Debe ser positivo'),
  cantidad: z.int('Obligatorio: debe ser un entero').min(1, 'Mínimo 1').max(10, 'Máximo 10 por compra'),
  email: z.email('No es un correo válido').optional(), // por defecto, el del usuario
});
export type NuevaCompra = z.infer<typeof NuevaCompra>;

// En la URL todo llega como texto: coerce lo convierte antes de comprobarlo.
export const ParametrosDeLista = z.object({
  limit: z.coerce
    .number('Debe ser un número')
    .int('Debe ser un entero')
    .min(1, 'Mínimo 1')
    .max(100, 'Máximo 100')
    .default(20),
  cursor: z.string().optional(),
  ciudad: z.string().trim().min(1, 'No puede estar vacío').optional(),
  desde: z.iso.datetime('Debe ser una fecha ISO 8601 acabada en Z').optional(),
  accesible: z.literal('true', 'Solo se admite true').optional(),
});

// El correo se normaliza antes de comprobarlo: la base lo guarda en minúsculas.
const correo = z.string('Obligatorio: debe ser un texto').trim().toLowerCase().pipe(z.email('No es un correo válido'));

export const Registro = z.strictObject({
  email: correo,
  contrasena: z.string('Obligatorio: debe ser un texto'),
});
export const Login = z.strictObject({
  email: correo,
  contrasena: z.string('Obligatorio: debe ser un texto'),
});
export const CambioDeContrasena = z.strictObject({
  actual: z.string('Obligatorio: debe ser un texto'),
  nueva: z.string('Obligatorio: debe ser un texto'),
});
// Lo único que se puede cambiar de una compra es el correo de las entradas.
export const CambioDeCompra = z.strictObject({ email: z.email('No es un correo válido') });
