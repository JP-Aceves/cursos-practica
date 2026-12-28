import { afterAll, describe, expect, it } from 'vitest';
import { conClaveSecreta, entrar, sinSesion } from '../rls/clientes.ts';
import { crearSincronizador } from '../../lib/stripe/sincronizar.ts';
import type { Instantanea } from '../../lib/stripe/estado.ts';
import { borrarEventos, clienteNuevo, equipoNuevo, filaDe, ligar } from './equipos.ts';

const admin = conClaveSecreta();
const eventos: string[] = [];
const evento = (sufijo: string) => {
  const id = `evt_prueba_${Date.now()}_${sufijo}`;
  eventos.push(id);
  return { id, tipo: 'customer.subscription.updated' };
};
afterAll(() => borrarEventos(eventos));

const segundos = (iso: string) => Math.floor(new Date(iso).getTime() / 1000);
const sub = (status: string, extra: Partial<Instantanea> = {}): Instantanea => ({
  id: 'sub_prueba',
  status,
  created: segundos('2026-11-01T00:00:00Z'),
  cancel_at: null,
  cancel_at_period_end: false,
  ended_at: null,
  items: { data: [{ current_period_end: segundos('2027-01-01T00:00:00Z') }] },
  ...extra,
});

function sincronizadorCon(respuesta: () => Instantanea[], ahora: () => Date = () => new Date()) {
  // `stripe_subscription_id` es único: cada cliente de prueba tiene su propia suscripción `sub_…`.
  return crearSincronizador({
    admin,
    listarSuscripciones: async (customerId) => respuesta().map((s) => ({ ...s, id: `sub_${customerId}` })),
    ahora,
  });
}

async function preparar(nombre: string) {
  const { id, ana } = await equipoNuevo(nombre);
  const customerId = clienteNuevo();
  await ligar(id, customerId);
  return { id, ana, customerId };
}

describe('aplicar_suscripcion_de_stripe', () => {
  it('un estado active deja el equipo en pro, con su renovación y el id de Stripe', async () => {
    const { id, customerId } = await preparar('Pro directo');
    const sincronizar = sincronizadorCon(() => [sub('active')]);
    const resultado = await sincronizar(customerId, evento('a'));
    expect(resultado).toEqual({ resultado: 'aplicado', estadoAnterior: 'gratuito', estado: 'pro' });
    const fila = await filaDe(id);
    expect(fila).toMatchObject({ estado: 'pro', stripe_subscription_id: `sub_${customerId}` });
    expect(new Date(fila.renueva_el!).toISOString()).toBe('2027-01-01T00:00:00.000Z');
  });

  it('el mismo evento otra vez es «repetido» y no toca la fila', async () => {
    const { id, customerId } = await preparar('Repetido');
    const sincronizar = sincronizadorCon(() => [sub('active')]);
    const e = evento('b');
    await sincronizar(customerId, e);
    const antes = await filaDe(id);
    const otra = await sincronizar(customerId, e);
    expect(otra.resultado).toBe('repetido');
    expect(await filaDe(id)).toEqual(antes);
  });

  it('una respuesta más vieja que la guardada es «obsoleto» y no la pisa', async () => {
    const { id, customerId } = await preparar('Obsoleto');
    const tarde = new Date('2026-12-10T10:00:00Z');
    const pronto = new Date('2026-12-10T09:59:00Z');
    await sincronizadorCon(() => [sub('canceled', { ended_at: segundos('2026-12-09T00:00:00Z') })], () => tarde)(customerId, evento('c1'));
    const resultado = await sincronizadorCon(() => [sub('active')], () => pronto)(customerId, evento('c2'));
    expect(resultado.resultado).toBe('obsoleto');
    expect((await filaDe(id)).estado).toBe('cancelado');
  });

  it('un cliente que no es de ningún equipo se ignora y su evento no se anota', async () => {
    const e = evento('d');
    const resultado = await sincronizadorCon(() => [sub('active')])('cus_de_nadie', e);
    expect(resultado.resultado).toBe('desconocido');
    const { count } = await admin.from('webhook_events').select('*', { count: 'exact', head: true }).eq('evento_id', e.id);
    expect(count).toBe(0);
  });

  it('el impago cuenta desde el primer fallo y se borra al volver a pagar', async () => {
    const { id, customerId } = await preparar('Impago');
    const primero = new Date('2026-12-01T08:00:00Z');
    const segundo = new Date('2026-12-04T08:00:00Z');
    await sincronizadorCon(() => [sub('past_due')], () => primero)(customerId, evento('e1'));
    await sincronizadorCon(() => [sub('past_due')], () => segundo)(customerId, evento('e2'));
    expect(new Date((await filaDe(id)).impago_desde!)).toEqual(primero);

    await sincronizadorCon(() => [sub('active')], () => new Date('2026-12-05T08:00:00Z'))(customerId, evento('e3'));
    expect(await filaDe(id)).toMatchObject({ estado: 'pro', impago_desde: null });
  });

  it('cancelar al final del periodo deja «cancelado» con su fecha y sigue dando acceso hasta ella', async () => {
    const { id, customerId } = await preparar('Cancela');
    await sincronizadorCon(() => [sub('active', { cancel_at: segundos('2027-01-01T00:00:00Z') })])(customerId, evento('f'));
    const fila = await filaDe(id);
    expect(fila.estado).toBe('cancelado');
    expect(new Date(fila.termina_el!).toISOString()).toBe('2027-01-01T00:00:00.000Z');
  });

  it('dos eventos desordenados dan el mismo resultado: se pregunta a Stripe, no se interpreta el evento', async () => {
    const { id, customerId } = await preparar('Desorden');
    // Llegan «deleted» y luego un «updated» viejo, pero los dos preguntan lo que Stripe dice ahora.
    const ahoraEnStripe = () => [sub('canceled', { ended_at: segundos('2026-12-09T00:00:00Z') })];
    await sincronizadorCon(ahoraEnStripe, () => new Date('2026-12-10T10:00:00Z'))(customerId, { id: evento('g1').id, tipo: 'customer.subscription.deleted' });
    await sincronizadorCon(ahoraEnStripe, () => new Date('2026-12-10T10:00:05Z'))(customerId, { id: evento('g2').id, tipo: 'customer.subscription.updated' });
    expect((await filaDe(id)).estado).toBe('cancelado');
  });

  it('cinco sincronizaciones a la vez del mismo equipo terminan sin error y con una fila coherente', async () => {
    const { id, customerId } = await preparar('Carrera');
    const sincronizar = sincronizadorCon(() => [sub('active')]);
    const resultados = await Promise.all([1, 2, 3, 4, 5].map((n) => sincronizar(customerId, evento(`h${n}`))));
    expect(resultados.every((r) => ['aplicado', 'obsoleto'].includes(r.resultado))).toBe(true);
    expect((await filaDe(id)).estado).toBe('pro');
  });

  it('la restricción de la tabla sigue mandando: impagado sin fecha de impago no entra', async () => {
    const { customerId } = await preparar('Restriccion');
    const { error } = await admin.rpc('aplicar_suscripcion_de_stripe', {
      p_customer_id: customerId,
      p_estado: 'impagado',
      p_visto_at: new Date().toISOString(),
    });
    expect(error?.code).toBe('23514');
  });
});

describe('quién puede tocar qué', () => {
  it('el admin del equipo lee su suscripción pero no la escribe, y no ve stripe_customers', async () => {
    const { id, ana, customerId } = await preparar('Permisos');
    const lectura = await ana.from('subscriptions').select('estado').eq('team_id', id).single();
    expect(lectura.data?.estado).toBe('gratuito');

    const escritura = await ana.from('subscriptions').update({ estado: 'gratuito' }).eq('team_id', id);
    expect(escritura.error?.code).toBe('42501');

    const clientes = await ana.from('stripe_customers').select('customer_id');
    expect(clientes.error?.code).toBe('42501');
    expect(customerId).toMatch(/^cus_/);
  });

  it('nadie con sesión ni sin ella ejecuta la función de aplicar', async () => {
    const args = { p_customer_id: 'cus_x', p_estado: 'pro', p_visto_at: new Date().toISOString() };
    const ana = await entrar('ana');
    expect((await ana.rpc('aplicar_suscripcion_de_stripe', args)).error?.code).toBe('42501');
    expect((await sinSesion().rpc('aplicar_suscripcion_de_stripe', args)).error?.code).toBe('42501');
  });
});
