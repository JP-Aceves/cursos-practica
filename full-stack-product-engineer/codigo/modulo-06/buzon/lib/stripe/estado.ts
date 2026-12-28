import type Stripe from 'stripe';
import * as z from 'zod';

// `Stripe.Subscription.Status` admite cualquier texto (`| OtherString`): el `never` de un `switch`
// no avisaría de un estado nuevo. Un esquema de Zod sí: un estado desconocido falla aquí.
export const EstadoStripe = z.enum([
  'trialing',
  'active',
  'incomplete',
  'incomplete_expired',
  'past_due',
  'canceled',
  'unpaid',
  'paused',
]);
export type EstadoStripe = z.infer<typeof EstadoStripe>;

// Lo único de la suscripción que mira el Buzón. Los tests lo construyen a mano.
export type Instantanea = Pick<
  Stripe.Subscription,
  'id' | 'status' | 'created' | 'cancel_at' | 'cancel_at_period_end' | 'ended_at'
> & { items: { data: Pick<Stripe.SubscriptionItem, 'current_period_end'>[] } };

// La fila que se guarda en `subscriptions`: los cuatro estados de shared/plan.ts y su fecha.
export type FilaSuscripcion = {
  estado: 'gratuito' | 'pro' | 'cancelado' | 'impagado';
  renuevaEl: Date | null;
  terminaEl: Date | null;
  impagoDesde: Date | null;
  subscriptionId: string | null;
};

const aFecha = (segundos: number) => new Date(segundos * 1000);

// Con un solo precio por suscripción, todos los ítems terminan a la vez: vale el más próximo.
function finDelPeriodo(sub: Instantanea): Date {
  const fines = sub.items.data.map((item) => item.current_period_end);
  if (fines.length === 0) throw new Error(`La suscripción ${sub.id} no trae ningún ítem`);
  return aFecha(Math.min(...fines));
}

export function aFilaLocal(sub: Instantanea | null, ahora: Date): FilaSuscripcion {
  const vacia = { renuevaEl: null, terminaEl: null, impagoDesde: null };
  if (sub === null) return { estado: 'gratuito', ...vacia, subscriptionId: null };
  const base = { subscriptionId: sub.id, ...vacia };

  switch (EstadoStripe.parse(sub.status)) {
    case 'active':
    case 'trialing': {
      // Cancelar desde el portal no cambia el estado: pone una fecha. Hasta ella sigue pagado.
      const fin = sub.cancel_at !== null ? aFecha(sub.cancel_at) : sub.cancel_at_period_end ? finDelPeriodo(sub) : null;
      return fin ? { ...base, estado: 'cancelado', terminaEl: fin } : { ...base, estado: 'pro', renuevaEl: finDelPeriodo(sub) };
    }
    case 'past_due':
      // La fecha real del primer fallo la conserva la base: aquí solo se propone «ahora».
      return { ...base, estado: 'impagado', impagoDesde: ahora };
    case 'unpaid':
      // Stripe ya reintentó y dejó de cobrar: sin acceso desde ya.
      return { ...base, estado: 'cancelado', terminaEl: ahora };
    case 'canceled':
      return { ...base, estado: 'cancelado', terminaEl: sub.ended_at !== null ? aFecha(sub.ended_at) : ahora };
    case 'incomplete':
    case 'incomplete_expired':
    case 'paused':
      return { ...base, estado: 'gratuito' };
  }
}

// Qué suscripción cuenta si un cliente tiene varias: la que da o puede dar acceso gana a la vieja.
const PRIORIDAD: Record<EstadoStripe, number> = {
  active: 0,
  trialing: 1,
  past_due: 2,
  unpaid: 3,
  paused: 4,
  incomplete: 5,
  incomplete_expired: 6,
  canceled: 7,
};

export function elegirSuscripcion(lista: readonly Instantanea[]): Instantanea | null {
  const ordenadas = [...lista].sort(
    (a, b) => PRIORIDAD[EstadoStripe.parse(a.status)] - PRIORIDAD[EstadoStripe.parse(b.status)] || b.created - a.created,
  );
  return ordenadas[0] ?? null;
}
