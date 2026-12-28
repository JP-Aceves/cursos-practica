import Stripe from 'stripe';
import { crearClienteStripe } from '../lib/stripe/cliente.ts';

// Lo que sí se puede ejecutar sin cuenta: el SDK real contra stripe-mock (STRIPE_MOCK_URL).
const url = new URL(process.env.STRIPE_MOCK_URL ?? 'http://127.0.0.1:12111');
const stripe = crearClienteStripe('sk_test_mock', { host: url.hostname, port: Number(url.port), protocol: 'http' });

console.log('versión del paquete:', Stripe.API_VERSION);

const cliente = await stripe.customers.create({ name: 'Aurora', metadata: { team_id: 'aaaaaaaa' } });
console.log('customers.create ->', cliente.id, `(object: ${cliente.object})`);

const precio = await stripe.prices.retrieve('price_mock_pro');
console.log('prices.retrieve ->', precio.id, 'unit_amount:', precio.unit_amount, 'currency:', precio.currency);

const sesion = await stripe.checkout.sessions.create({
  mode: 'subscription',
  customer: cliente.id,
  line_items: [{ price: 'price_mock_pro', quantity: 1 }],
  success_url: 'http://localhost:3000/cuenta?session_id={CHECKOUT_SESSION_ID}',
  cancel_url: 'http://localhost:3000/precios',
});
console.log('checkout.sessions.create ->', sesion.id, 'mode:', sesion.mode, 'ui_mode:', sesion.ui_mode, 'url:', sesion.url?.slice(0, 32) + '…');

const portal = await stripe.billingPortal.sessions.create({ customer: cliente.id, return_url: 'http://localhost:3000/cuenta' });
console.log('billingPortal.sessions.create ->', portal.id, 'url:', portal.url.slice(0, 24) + '…');

const lista = await stripe.subscriptions.list({ customer: cliente.id, status: 'all', limit: 10 });
const primera = lista.data[0];
console.log('subscriptions.list ->', lista.data.length, 'suscripción(es); status:', primera?.status, 'billing_mode:', primera?.billing_mode.type);
console.log('current_period_end está en el ítem:', typeof primera?.items.data[0]?.current_period_end === 'number', '| en la suscripción:', 'current_period_end' in (primera ?? {}));

// Lo que un tutorial viejo envía: el servidor simulado, con el esquema de esta versión, lo comprueba.
try {
  await stripe.checkout.sessions.create({
    mode: 'subscription',
    line_items: [{ price: 'price_mock_pro', quantity: 1 }],
    success_url: 'http://localhost:3000/ok',
    // @ts-expect-error `payment_method_types` ya no existe en los parámetros de esta versión
    payment_method_types: ['card'],
  });
  console.log('payment_method_types: aceptado');
} catch (error) {
  console.log('payment_method_types ->', error instanceof Stripe.errors.StripeError ? `${error.type} ${error.statusCode}: ${error.message}` : error);
}
