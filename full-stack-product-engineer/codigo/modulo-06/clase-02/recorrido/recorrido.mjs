// Recorrido de la clase 02 con Playwright (FE07 c03): alta, equipo, precios, Checkout y portal.
// Corre contra `next start` con stripe-mock: Checkout y el portal no se abren, se captura la URL a la que irían.
import { createHmac } from 'node:crypto';
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/pw/')('@playwright/test');

const base = 'http://127.0.0.1:57303';
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secreta = process.env.SUPABASE_SECRET_KEY;
const correo = `pagos+${Date.now()}@aurora.test`;
const rest = async (ruta) => (await fetch(`${supabase}/rest/v1/${ruta}`, { headers: { apikey: secreta, authorization: `Bearer ${secreta}` } })).json();

const navegador = await chromium.launch();
const pagina = await navegador.newPage();
const salidas = [];
await pagina.route('**', (ruta) => {
  const url = ruta.request().url();
  if (url.startsWith(base) || url.startsWith(supabase)) return ruta.continue();
  salidas.push(new URL(url).host);
  return ruta.abort();
});

await pagina.goto(`${base}/registro`);
await pagina.getByLabel('Nombre').fill('Pagos');
await pagina.getByLabel('Correo').fill(correo);
await pagina.getByLabel('Contraseña').fill('prueba-local-123');
await pagina.getByRole('button', { name: /crear/i }).click();
await pagina.waitForURL('**/equipo/nuevo');
await pagina.getByLabel('Nombre del equipo').fill('Equipo de pagos');
await pagina.getByRole('button', { name: /crear/i }).click();
await pagina.waitForURL(`${base}/`);
console.log('1. alta y equipo: ok');

await pagina.goto(`${base}/precios`);
await pagina.getByRole('button', { name: 'Contratar Pro' }).waitFor();
console.log('2. /precios: botón «Contratar Pro» visible para el admin;', 'texto del precio:', await pagina.locator('text=/precio se muestra|€/').last().textContent());

const equipo = (await rest(`teams?select=id&nombre=eq.${encodeURIComponent('Equipo de pagos')}&order=created_at.desc&limit=1`))[0].id;
console.log('   clientes de Stripe del equipo antes:', (await rest(`stripe_customers?team_id=eq.${equipo}`)).length);

await pagina.getByRole('button', { name: 'Contratar Pro' }).click();
await pagina.waitForTimeout(1500);
console.log('3. tras pulsar: el navegador intentó ir a', salidas.at(-1) ?? '(ninguna URL)');
console.log('   clientes de Stripe del equipo después:', (await rest(`stripe_customers?team_id=eq.${equipo}`)).length);

await pagina.goto(`${base}/cuenta?session_id=cs_test_de_otro`);
console.log('4. /cuenta con una sesión de Checkout ajena:', (await pagina.getByTestId('estado').textContent())?.trim());

// stripe-mock devuelve siempre la misma `sub_…` a todos los clientes y la columna es única:
// se libera el id que dejó una ejecución anterior. Con Stripe de verdad no hace falta.
await fetch(`${supabase}/rest/v1/subscriptions?stripe_subscription_id=not.is.null`, { method: 'PATCH', headers: { apikey: secreta, authorization: `Bearer ${secreta}`, 'content-type': 'application/json' }, body: JSON.stringify({ stripe_subscription_id: null }) });

// El webhook, firmado a mano como lo explica la documentación: HMAC-SHA256 de «t.cuerpo» con el secreto.
const [cliente] = await rest(`stripe_customers?select=customer_id&team_id=eq.${equipo}`);
const cuerpo = JSON.stringify({ id: `evt_recorrido_${Date.now()}`, object: 'event', type: 'invoice.paid', created: Math.floor(Date.now() / 1000), data: { object: { id: 'in_1', customer: cliente.customer_id } } });
const t = Math.floor(Date.now() / 1000);
const firma = createHmac('sha256', process.env.STRIPE_WEBHOOK_SECRET).update(`${t}.${cuerpo}`).digest('hex');
const respuesta = await fetch(`${base}/api/webhooks/stripe`, { method: 'POST', body: cuerpo, headers: { 'stripe-signature': `t=${t},v1=${firma}` } });
console.log('5. webhook firmado a mano:', respuesta.status, await respuesta.text());

await pagina.goto(`${base}/cuenta`);
console.log('6. /cuenta:', (await pagina.getByTestId('estado').textContent())?.trim());
await pagina.getByRole('button', { name: 'Gestionar suscripción' }).click();
await pagina.waitForTimeout(1500);
console.log('7. «Gestionar suscripción»: el navegador intentó ir a', salidas.at(-1));

// Un cobro fallido, como lo dejaría el webhook de un `past_due`: la base recibe el estado y la página lo enseña.
const rpc = await fetch(`${supabase}/rest/v1/rpc/aplicar_suscripcion_de_stripe`, {
  method: 'POST',
  headers: { apikey: secreta, authorization: `Bearer ${secreta}`, 'content-type': 'application/json' },
  body: JSON.stringify({ p_customer_id: cliente.customer_id, p_estado: 'impagado', p_visto_at: new Date().toISOString(), p_impago_desde: new Date().toISOString() }),
});
console.log('8. estado impagado aplicado:', rpc.status, await rpc.text());
await pagina.goto(`${base}/cuenta`);
console.log('9. /cuenta:', (await pagina.getByTestId('estado').textContent())?.trim(), '|', (await pagina.locator('[data-slot=alert]').textContent())?.trim());
console.log('   acceso:', (await pagina.locator('text=/El equipo (no )?tiene acceso/').textContent())?.trim());
await navegador.close();
console.log('equipo:', equipo);
