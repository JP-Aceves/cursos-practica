import { entornoServidor } from '@/shared/env';
import { clienteStripe } from '@/lib/stripe/cliente';
import { sincronizadorDeProduccion } from '@/lib/stripe/produccion';
import { recibirStripe } from '@/lib/stripe/webhook';

// La ruta del webhook de Stripe es esta y solo esta. El matcher de proxy.ts excluye `api/webhooks`:
// no lleva sesión, lleva firma.
export async function POST(peticion: Request) {
  const entorno = entornoServidor();
  return recibirStripe(peticion, {
    secreto: entorno.STRIPE_WEBHOOK_SECRET,
    construir: (cuerpo, firma, secreto) => clienteStripe().webhooks.constructEvent(cuerpo, firma, secreto),
    sincronizar: sincronizadorDeProduccion(),
  });
}
