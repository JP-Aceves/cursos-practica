import Stripe from 'stripe';
import { equipoDelCliente } from './clientes.ts';
import type { Sincronizacion } from './sincronizar.ts';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../shared/database.types.ts';

// La página de éxito adelanta lo que el webhook garantiza: si el usuario está presente, no espera
// al evento. Solo sincroniza si la sesión de Checkout es del equipo de quien mira la página.
export async function sincronizarTrasCheckout(
  deps: {
    stripe: Pick<Stripe, 'checkout'>;
    admin: SupabaseClient<Database>;
    sincronizar: (customerId: string) => Promise<Sincronizacion>;
  },
  equipoId: string,
  sessionId: string,
): Promise<'sincronizada' | 'ajena'> {
  let sesion: Stripe.Checkout.Session;
  try {
    sesion = await deps.stripe.checkout.sessions.retrieve(sessionId);
  } catch (error) {
    // Un `session_id` inventado no existe en Stripe: la página sigue, sin sincronizar nada.
    if (error instanceof Stripe.errors.StripeInvalidRequestError && error.statusCode === 404) return 'ajena';
    throw error;
  }
  const customerId = typeof sesion.customer === 'string' ? sesion.customer : sesion.customer?.id;
  if (!customerId || (await equipoDelCliente(deps.admin, customerId)) !== equipoId) return 'ajena';
  await deps.sincronizar(customerId);
  return 'sincronizada';
}
