import Stripe from 'stripe';
import * as z from 'zod';
import type { Origen, Sincronizacion } from './sincronizar.ts';

// Los eventos que cambian lo que el Buzón guarda. Stripe puede mandar cientos de tipos: este
// endpoint se suscribe solo a estos, y cualquier otro que llegue se acepta y se ignora.
export const EVENTOS_RELEVANTES: ReadonlySet<string> = new Set([
  'checkout.session.completed',
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'customer.subscription.paused',
  'customer.subscription.resumed',
  'invoice.paid',
  'invoice.payment_failed',
  'invoice.payment_action_required',
]);

export type Dependencias = {
  secreto: string;
  // `stripe.webhooks.constructEvent`: verifica la firma sobre los bytes y devuelve el evento.
  construir: (cuerpo: Uint8Array, firma: string, secreto: string) => Stripe.Event;
  sincronizar: (customerId: string, origen: Origen) => Promise<Sincronizacion>;
};

const responder = (estado: number, cuerpo?: object) =>
  cuerpo === undefined ? new Response(null, { status: estado }) : Response.json(cuerpo, { status: estado });

// `customer` llega como texto, como objeto si se pidió expandido, o `null`.
const ConCliente = z.object({
  customer: z.union([z.string(), z.object({ id: z.string() })]).nullish(),
});

export async function recibirStripe(peticion: Request, deps: Dependencias): Promise<Response> {
  // 1. Los bytes tal como llegaron: la firma se calcula sobre ellos, no sobre un JSON reescrito.
  const bytes = new Uint8Array(await peticion.arrayBuffer());
  const firma = peticion.headers.get('stripe-signature');
  if (!firma) return responder(400, { error: 'Falta Stripe-Signature' });

  let evento: Stripe.Event;
  try {
    evento = deps.construir(bytes, firma, deps.secreto);
  } catch (error) {
    // Un error de firma es 400. Cualquier otro fallo es del Buzón y sube como 500: Stripe reintenta.
    if (error instanceof Stripe.errors.StripeSignatureVerificationError) {
      return responder(400, { error: 'Firma no válida' });
    }
    throw error;
  }

  if (!EVENTOS_RELEVANTES.has(evento.type)) return responder(200, { resultado: 'ignorado' });

  const cliente = ConCliente.safeParse(evento.data.object);
  const customerId = cliente.success
    ? typeof cliente.data.customer === 'string'
      ? cliente.data.customer
      : cliente.data.customer?.id
    : undefined;
  if (!customerId) return responder(200, { resultado: 'sin-cliente' });

  // 2. Sincronizar es una consulta a Stripe y una escritura: cabe antes de responder.
  const { resultado } = await deps.sincronizar(customerId, { id: evento.id, tipo: evento.type });
  return responder(200, { resultado });
}
