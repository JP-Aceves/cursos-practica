import { describe, expect, it } from 'vitest';
import Stripe from 'stripe';
import { abrirCheckout, abrirPortalDeClientes, Plan, precioDelPlan } from '../../lib/stripe/checkout.ts';
import { asegurarClienteDeStripe, clienteDelEquipo } from '../../lib/stripe/clientes.ts';
import { sincronizarTrasCheckout } from '../../lib/stripe/exito.ts';
import { conClaveSecreta } from '../rls/clientes.ts';
import { equipoNuevo } from './equipos.ts';
import { stripeConPeticiones } from './stripe-simulado.ts';

const admin = conClaveSecreta();

describe('el cliente de Stripe del equipo', () => {
  it('se crea una vez, se liga al equipo y la segunda vez no vuelve a llamar a Stripe', async () => {
    const { stripe, peticiones } = stripeConPeticiones();
    const { id } = await equipoNuevo('Cliente de Stripe');
    const primero = await asegurarClienteDeStripe({ stripe, admin }, { id, nombre: 'Cliente de Stripe' }, 'ana@aurora.test');
    const segundo = await asegurarClienteDeStripe({ stripe, admin }, { id, nombre: 'Cliente de Stripe' }, 'ana@aurora.test');
    expect(segundo).toBe(primero);
    expect(await clienteDelEquipo(admin, id)).toBe(primero);
    const creaciones = peticiones.filter((p) => p.ruta === '/v1/customers' && p.metodo === 'POST');
    expect(creaciones).toHaveLength(1);
    expect(creaciones[0]?.cuerpo.get('metadata[team_id]')).toBe(id);
  });

  it('dos peticiones a la vez dejan una sola fila ligada', async () => {
    const { stripe } = stripeConPeticiones();
    const { id } = await equipoNuevo('Dos pestañas');
    const equipo = { id, nombre: 'Dos pestañas' };
    const [a, b] = await Promise.all([
      asegurarClienteDeStripe({ stripe, admin }, equipo, null),
      asegurarClienteDeStripe({ stripe, admin }, equipo, null),
    ]);
    expect(a).toBe(b);
    const { count } = await admin.from('stripe_customers').select('*', { count: 'exact', head: true }).eq('team_id', id);
    expect(count).toBe(1);
  });
});

describe('Checkout y portal', () => {
  it('el precio sale del servidor y la petición no lleva payment_method_types', async () => {
    const { stripe, peticiones } = stripeConPeticiones();
    const precio = precioDelPlan(Plan.parse('pro'), { STRIPE_PRICE_PRO: 'price_del_servidor' });
    const url = await abrirCheckout(stripe, { equipoId: 'eq_1', customerId: 'cus_1', precio, origen: 'http://localhost:3000' });
    expect(url).toMatch(/^https:\/\/checkout\.stripe\.com\//);
    const cuerpo = peticiones.find((p) => p.ruta === '/v1/checkout/sessions')!.cuerpo;
    expect(cuerpo.get('mode')).toBe('subscription');
    expect(cuerpo.get('line_items[0][price]')).toBe('price_del_servidor');
    expect(cuerpo.get('success_url')).toBe('http://localhost:3000/cuenta?session_id={CHECKOUT_SESSION_ID}');
    expect([...cuerpo.keys()].some((clave) => clave.startsWith('payment_method_types'))).toBe(false);
  });

  it('un plan que no existe no pasa el esquema: el navegador no elige precios', () => {
    expect(Plan.safeParse('price_de_otro_plan').success).toBe(false);
    expect(Plan.safeParse('gratis').success).toBe(false);
  });

  it('la sesión del portal lleva el cliente y la URL de vuelta', async () => {
    const { stripe, peticiones } = stripeConPeticiones();
    const url = await abrirPortalDeClientes(stripe, 'cus_1', 'http://localhost:3000');
    expect(url).toMatch(/^https:\/\//);
    const cuerpo = peticiones.find((p) => p.ruta === '/v1/billing_portal/sessions')!.cuerpo;
    expect(cuerpo.get('customer')).toBe('cus_1');
    expect(cuerpo.get('return_url')).toBe('http://localhost:3000/cuenta');
  });
});

describe('la página de éxito', () => {
  it('no sincroniza una sesión de Checkout que es de otro cliente', async () => {
    const { id } = await equipoNuevo('Éxito ajeno');
    let sincronizadas = 0;
    const resultado = await sincronizarTrasCheckout(
      {
        stripe: { checkout: { sessions: { retrieve: async () => ({ customer: 'cus_de_otro' }) } } } as never,
        admin,
        sincronizar: async () => {
          sincronizadas++;
          return { resultado: 'aplicado', estadoAnterior: null, estado: 'pro' as const };
        },
      },
      id,
      'cs_1',
    );
    expect(resultado).toBe('ajena');
    expect(sincronizadas).toBe(0);
  });

  it('un session_id que no existe en Stripe no rompe la página ni sincroniza', async () => {
    const { id } = await equipoNuevo('Éxito inventado');
    const noExiste = new Stripe.errors.StripeInvalidRequestError({ message: 'No such checkout.session', statusCode: 404 });
    const resultado = await sincronizarTrasCheckout(
      {
        stripe: { checkout: { sessions: { retrieve: async () => Promise.reject(noExiste) } } } as never,
        admin,
        sincronizar: async () => {
          throw new Error('no debería sincronizar');
        },
      },
      id,
      'cs_inventada',
    );
    expect(resultado).toBe('ajena');
  });
});
