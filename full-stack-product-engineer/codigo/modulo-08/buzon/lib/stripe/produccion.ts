import 'server-only';
import { clienteAdmin } from '../supabase/admin.ts';
import { clienteStripe } from './cliente.ts';
import { crearSincronizador } from './sincronizar.ts';

// El sincronizador con las piezas reales: el webhook, la página de éxito y la reconciliación
// llaman a esta misma función y comparten cliente de Stripe y clave secreta de Supabase.
export function sincronizadorDeProduccion() {
  const stripe = clienteStripe();
  return crearSincronizador({
    admin: clienteAdmin(),
    listarSuscripciones: async (customerId) =>
      (await stripe.subscriptions.list({ customer: customerId, status: 'all', limit: 10 })).data,
  });
}
