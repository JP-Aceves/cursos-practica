import 'server-only';
import { clienteAdmin } from '../supabase/admin.ts';
import { avisoDeCambio } from './cambios-de-suscripcion.ts';
import { emitirDesdeElServidor } from './emisor.ts';

// El aviso con las piezas reales, para pasarlo al webhook de Stripe.
export function avisoDeCambioDeProduccion() {
  return avisoDeCambio({ admin: clienteAdmin(), emitir: emitirDesdeElServidor() });
}
