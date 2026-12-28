import type Stripe from 'stripe';
import * as z from 'zod';
import type { EntornoServidor } from '../../shared/env.ts';
import { ErrorStripe } from './clientes.ts';

// Lo que el navegador puede pedir es un nombre de plan. El `price_…` sale de aquí, del servidor.
export const Plan = z.enum(['pro']);
export type Plan = z.infer<typeof Plan>;

export function precioDelPlan(plan: Plan, entorno: Pick<EntornoServidor, 'STRIPE_PRICE_PRO'>): string {
  switch (plan) {
    case 'pro':
      return entorno.STRIPE_PRICE_PRO;
  }
}

export type PeticionCheckout = { equipoId: string; customerId: string; precio: string; origen: string };

export async function abrirCheckout(stripe: Stripe, p: PeticionCheckout): Promise<string> {
  // No hay `payment_method_types`: Endive lo quitó y los métodos se activan en el Dashboard.
  const sesion = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer: p.customerId,
    client_reference_id: p.equipoId,
    line_items: [{ price: p.precio, quantity: 1 }],
    subscription_data: { metadata: { team_id: p.equipoId } },
    success_url: `${p.origen}/cuenta?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${p.origen}/precios`,
  });
  if (!sesion.url) throw new ErrorStripe('Checkout no devolvió una URL');
  return sesion.url;
}

export async function abrirPortalDeClientes(stripe: Stripe, customerId: string, origen: string): Promise<string> {
  const sesion = await stripe.billingPortal.sessions.create({ customer: customerId, return_url: `${origen}/cuenta` });
  return sesion.url;
}
