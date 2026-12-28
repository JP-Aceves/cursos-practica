import { afterAll, describe, expect, it } from 'vitest';
import { crearClienteStripe } from '../../lib/stripe/cliente.ts';
import { crearSincronizador } from '../../lib/stripe/sincronizar.ts';
import type { Instantanea } from '../../lib/stripe/estado.ts';
import { recibirStripe } from '../../lib/stripe/webhook.ts';
import { avisoDeCambio } from '../../lib/analitica/cambios-de-suscripcion.ts';
import { emisorDeServidor } from '../../lib/analitica/servidor.ts';
import { crearPosthogSimulado } from '../../scripts/posthog-simulado.ts';
import { conClaveSecreta } from '../rls/clientes.ts';
import { borrarEventos, clienteNuevo, equipoNuevo, ligar } from '../pagos/equipos.ts';

const admin = conClaveSecreta();
const SECRETO = 'whsec_secreto_inventado_para_los_tests';
const stripe = crearClienteStripe('sk_test_ejemplo');
const eventosUsados: string[] = [];
afterAll(() => borrarEventos(eventosUsados));

const segundos = (iso: string) => Math.floor(new Date(iso).getTime() / 1000);
const suscripcion = (customerId: string, extra: Partial<Instantanea> = {}): Instantanea => ({
  id: `sub_${customerId}`,
  status: 'active',
  created: segundos('2026-11-01T00:00:00Z'),
  cancel_at: null,
  cancel_at_period_end: false,
  ended_at: null,
  items: { data: [{ current_period_end: segundos('2027-01-01T00:00:00Z') }] },
  ...extra,
});

// El Route Handler del webhook con sus piezas: la base de verdad, el emisor de verdad y un PostHog simulado.
async function montar(estadoDeStripe: (customerId: string) => Instantanea) {
  const posthog = await crearPosthogSimulado();
  const pendientes: Promise<unknown>[] = [];
  const emitir = emisorDeServidor({
    token: 'phc_prueba',
    host: posthog.url,
    programar: (tarea) => pendientes.push(tarea()),
  });
  const sincronizar = crearSincronizador({ admin, listarSuscripciones: async (c) => [estadoDeStripe(c)] });
  const alCambiar = avisoDeCambio({ admin, emitir });

  async function entregar(customerId: string, eventoId: string, tipo: string) {
    eventosUsados.push(eventoId);
    const cuerpo = JSON.stringify({
      id: eventoId, object: 'event', type: tipo, created: 1_800_000_000,
      data: { object: { id: `sub_${customerId}`, object: 'subscription', customer: customerId } },
    });
    const peticion = new Request('http://localhost/api/webhooks/stripe', {
      method: 'POST',
      body: cuerpo,
      headers: { 'stripe-signature': stripe.webhooks.generateTestHeaderString({ payload: cuerpo, secret: SECRETO }) },
    });
    const respuesta = await recibirStripe(peticion, {
      secreto: SECRETO,
      construir: (c, f, s) => stripe.webhooks.constructEvent(c, f, s),
      sincronizar,
      alCambiar,
    });
    await Promise.all(pendientes.splice(0)); // lo que `after()` haría tras responder
    return respuesta;
  }
  return { posthog, entregar };
}

describe('eventos de negocio desde el webhook de Stripe', () => {
  it('un reintento de Stripe con el mismo evento no duplica subscription_started', async () => {
    const { id, ana } = await equipoNuevo('Analítica uno');
    void ana;
    const customerId = clienteNuevo();
    await ligar(id, customerId);
    const { posthog, entregar } = await montar((c) => suscripcion(c));

    await entregar(customerId, `evt_analitica_${customerId}_1`, 'customer.subscription.created');
    await entregar(customerId, `evt_analitica_${customerId}_1`, 'customer.subscription.created'); // el reintento

    const salidos = posthog.eventos.filter((e) => e.evento === 'subscription_started');
    expect(salidos).toHaveLength(1);
    expect(salidos[0]).toMatchObject({ distinctId: id });
    expect(salidos[0]?.propiedades).toMatchObject({ plan: 'pro', from_status: 'gratuito', options: { process_person_profile: false } });
    await posthog.cerrar();
  });

  it('otro evento de Stripe con el mismo estado tampoco: ya no hay cambio', async () => {
    const { id } = await equipoNuevo('Analítica dos');
    const customerId = clienteNuevo();
    await ligar(id, customerId);
    const { posthog, entregar } = await montar((c) => suscripcion(c));

    await entregar(customerId, `evt_analitica_${customerId}_a`, 'customer.subscription.created');
    await entregar(customerId, `evt_analitica_${customerId}_b`, 'invoice.paid');

    expect(posthog.eventos.filter((e) => e.evento === 'subscription_started')).toHaveLength(1);
    await posthog.cerrar();
  });

  it('cancelar desde el portal emite subscription_canceled una vez', async () => {
    const { id } = await equipoNuevo('Analítica tres');
    const customerId = clienteNuevo();
    await ligar(id, customerId);
    let cancelada = false;
    const { posthog, entregar } = await montar((c) =>
      suscripcion(c, cancelada ? { cancel_at_period_end: true } : {}),
    );

    await entregar(customerId, `evt_analitica_${customerId}_alta`, 'customer.subscription.created');
    cancelada = true;
    await entregar(customerId, `evt_analitica_${customerId}_baja`, 'customer.subscription.updated');
    await entregar(customerId, `evt_analitica_${customerId}_baja`, 'customer.subscription.updated');

    expect(posthog.eventos.map((e) => e.evento)).toEqual(['subscription_started', 'subscription_canceled']);
    await posthog.cerrar();
  });
});
