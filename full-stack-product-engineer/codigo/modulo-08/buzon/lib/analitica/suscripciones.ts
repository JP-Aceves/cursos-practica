import type { NombreDeServidor, PropsDe } from './plan.ts';

export type Transicion = {
  [N in Extract<NombreDeServidor, 'subscription_started' | 'subscription_canceled'>]: { nombre: N; props: PropsDe<N> };
}[Extract<NombreDeServidor, 'subscription_started' | 'subscription_canceled'>];

type Estado = 'gratuito' | 'pro' | 'cancelado' | 'impagado';

// Qué evento de negocio deja un cambio de estado de la suscripción. Una renovación, un cambio de
// fecha o un cobro recuperado (impagado → pro) no son hechos nuevos del negocio: devuelven null.
export function eventoDeTransicion(anterior: string | null, nuevo: Estado): Transicion | null {
  if (nuevo === 'pro' && (anterior === null || anterior === 'gratuito' || anterior === 'cancelado')) {
    return { nombre: 'subscription_started', props: { plan: 'pro', from_status: anterior ?? 'gratuito' } };
  }
  if (nuevo === 'cancelado' && (anterior === 'pro' || anterior === 'impagado')) {
    return { nombre: 'subscription_canceled', props: { plan: 'pro' } };
  }
  return null;
}
