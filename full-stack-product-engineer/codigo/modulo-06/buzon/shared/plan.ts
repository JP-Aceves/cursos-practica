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

// Los días que un equipo con un cobro fallido conserva el plan Pro mientras Stripe reintenta.
// Es una decisión de producto, no una regla de Stripe: 0 la quita en el primer fallo.
export const DIAS_DE_GRACIA = 3;
const MS_POR_DIA = 24 * 60 * 60 * 1000;

// La única función que decide si un equipo tiene lo de pago. Los estados de Stripe se traducen
// a estos cuatro antes de llegar aquí (lib/stripe/estado.ts): esta función no sabe de Stripe.
export function tieneAcceso(suscripcion: Suscripcion, ahora: Date): boolean {
  switch (suscripcion.estado) {
    case 'pro':
      return true;
    case 'cancelado':
      return ahora < suscripcion.terminaEl;
    case 'impagado':
      return ahora.getTime() < suscripcion.desde.getTime() + DIAS_DE_GRACIA * MS_POR_DIA;
    case 'gratuito':
      return false;
    default: {
      const sinContemplar: never = suscripcion;
      throw new Error(`Estado sin contemplar: ${JSON.stringify(sinContemplar)}`);
    }
  }
}

// Si el equipo ya tiene una suscripción viva en Stripe (pagada, impagada o cancelada con periodo
// por delante), abrir otro Checkout crearía una segunda suscripción y se cobraría dos veces.
export function puedeContratar(suscripcion: Suscripcion, ahora: Date): boolean {
  switch (suscripcion.estado) {
    case 'gratuito':
      return true;
    case 'cancelado':
      return ahora >= suscripcion.terminaEl;
    case 'pro':
    case 'impagado':
      return false;
    default: {
      const sinContemplar: never = suscripcion;
      throw new Error(`Estado sin contemplar: ${JSON.stringify(sinContemplar)}`);
    }
  }
}

export function puedeUsar(suscripcion: Suscripcion, funcion: Funcion, ahora: Date): boolean {
  return funcion === 'votar' || tieneAcceso(suscripcion, ahora);
}
