import * as z from 'zod';

// Una fecha ISO con hora y zona (Z) entra como texto y sale como Date.
const FechaIso = z.iso.datetime().transform((texto) => new Date(texto));

export const Suscripcion = z.discriminatedUnion('estado', [
  z.object({ estado: z.literal('gratuito') }),
  z.object({ estado: z.literal('pro'), renuevaEl: FechaIso }),
  z.object({ estado: z.literal('cancelado'), terminaEl: FechaIso }),
  z.object({ estado: z.literal('impagado'), desde: FechaIso }),
]);

export type SuscripcionEntrada = z.input<typeof Suscripcion>;
export type Suscripcion = z.output<typeof Suscripcion>;

export type Funcion = 'votar' | 'exportar' | 'clasificarConIA';

export function puedeUsar(suscripcion: Suscripcion, funcion: Funcion, ahora: Date): boolean {
  switch (suscripcion.estado) {
    case 'gratuito':
    case 'impagado':
      return funcion === 'votar';
    case 'pro':
      return true;
    case 'cancelado':
      return funcion === 'votar' || ahora < suscripcion.terminaEl;
    default: {
      const sinContemplar: never = suscripcion;
      throw new Error(`Estado sin contemplar: ${JSON.stringify(sinContemplar)}`);
    }
  }
}
