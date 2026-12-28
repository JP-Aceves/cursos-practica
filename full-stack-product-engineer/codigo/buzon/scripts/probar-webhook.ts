import { createClient } from '@supabase/supabase-js';
import { crearClienteStripe } from '../lib/stripe/cliente.ts';

// Hace de `stripe trigger` y `stripe events resend` sin cuenta: firma eventos con el SDK y un secreto
// inventado, y los manda al Route Handler que corre con `next start`.
const base = process.argv[2] ?? 'http://127.0.0.1:57303';
const secreto = process.env.STRIPE_WEBHOOK_SECRET!;
const stripe = crearClienteStripe('sk_test_ejemplo');

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
  auth: { persistSession: false },
});
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
  auth: { persistSession: false },
});

await supabase.auth.signInWithPassword({ email: 'ana@aurora.test', password: 'prueba-local-123' });
const { data: equipoId } = await supabase.rpc('crear_equipo', { nombre_equipo: `Webhook ${Date.now()}` });
const customerId = `cus_script_${Date.now()}`;
await admin.from('stripe_customers').insert({ team_id: equipoId as string, customer_id: customerId });

// stripe-mock devuelve siempre la misma `sub_…` y la columna es única: se libera la de una ejecución anterior.
await admin.from('subscriptions').update({ stripe_subscription_id: null }).not('stripe_subscription_id', 'is', null);

const evento = (id: string, tipo: string) =>
  JSON.stringify({ id, object: 'event', type: tipo, created: Math.floor(Date.now() / 1000), data: { object: { id: 'sub_x', customer: customerId } } });

async function enviar(titulo: string, cuerpo: string, firma: string | null) {
  const respuesta = await fetch(`${base}/api/webhooks/stripe`, {
    method: 'POST',
    body: cuerpo,
    headers: { 'content-type': 'application/json', ...(firma ? { 'stripe-signature': firma } : {}) },
    redirect: 'manual',
  });
  console.log(`${titulo.padEnd(34)} ${respuesta.status} ${await respuesta.text()}`);
}
const estado = async () => {
  const { data } = await admin.from('subscriptions').select('estado, renueva_el').eq('team_id', equipoId as string).single();
  return `${data?.estado} (renueva_el: ${data?.renueva_el ? 'con fecha' : 'null'})`;
};

const id = `evt_script_${Date.now()}`;
const cuerpo = evento(id, 'customer.subscription.created');
console.log('antes:', await estado());
await enviar('sin cabecera de firma', cuerpo, null);
await enviar('firma de otro secreto', cuerpo, stripe.webhooks.generateTestHeaderString({ payload: cuerpo, secret: 'whsec_otro' }));
await enviar('firma buena', cuerpo, stripe.webhooks.generateTestHeaderString({ payload: cuerpo, secret: secreto }));
console.log('después:', await estado());
await enviar('el mismo evento otra vez (resend)', cuerpo, stripe.webhooks.generateTestHeaderString({ payload: cuerpo, secret: secreto }));
const otro = evento(`${id}_b`, 'charge.succeeded');
await enviar('un tipo que no se escucha', otro, stripe.webhooks.generateTestHeaderString({ payload: otro, secret: secreto }));
const sinEquipo = evento(`${id}_c`, 'invoice.paid').replace(customerId, 'cus_de_nadie');
await enviar('un cliente que no es de ningún equipo', sinEquipo, stripe.webhooks.generateTestHeaderString({ payload: sinEquipo, secret: secreto }));
