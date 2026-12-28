import { describe, expect, it } from 'vitest';
import { aFilaLocal, elegirSuscripcion, type Instantanea } from './estado.ts';

const ahora = new Date('2026-12-10T09:00:00Z');
const segundos = (iso: string) => Math.floor(new Date(iso).getTime() / 1000);

function suscripcion(cambios: Partial<Instantanea> & { status: string }): Instantanea {
  return {
    id: 'sub_1',
    created: segundos('2026-11-01T00:00:00Z'),
    cancel_at: null,
    cancel_at_period_end: false,
    ended_at: null,
    items: { data: [{ current_period_end: segundos('2027-01-01T00:00:00Z') }] },
    ...cambios,
  };
}

describe('aFilaLocal: los ocho estados de Stripe en los cuatro del Buzón', () => {
  it('sin suscripción: gratuito', () => {
    expect(aFilaLocal(null, ahora)).toMatchObject({ estado: 'gratuito', subscriptionId: null });
  });

  it('active: pro, con la fecha de renovación', () => {
    expect(aFilaLocal(suscripcion({ status: 'active' }), ahora)).toMatchObject({
      estado: 'pro',
      renuevaEl: new Date('2027-01-01T00:00:00Z'),
      subscriptionId: 'sub_1',
    });
  });

  it('trialing: pro', () => {
    expect(aFilaLocal(suscripcion({ status: 'trialing' }), ahora).estado).toBe('pro');
  });

  it('active con cancel_at: cancelado hasta esa fecha', () => {
    const fila = aFilaLocal(suscripcion({ status: 'active', cancel_at: segundos('2027-01-01T00:00:00Z') }), ahora);
    expect(fila).toMatchObject({ estado: 'cancelado', terminaEl: new Date('2027-01-01T00:00:00Z') });
  });

  it('active con cancel_at_period_end (modo clásico): cancelado al final del periodo', () => {
    const fila = aFilaLocal(suscripcion({ status: 'active', cancel_at_period_end: true }), ahora);
    expect(fila).toMatchObject({ estado: 'cancelado', terminaEl: new Date('2027-01-01T00:00:00Z') });
  });

  it('past_due: impagado desde ahora', () => {
    expect(aFilaLocal(suscripcion({ status: 'past_due' }), ahora)).toMatchObject({ estado: 'impagado', impagoDesde: ahora });
  });

  it('unpaid: cancelado ya, sin esperar', () => {
    expect(aFilaLocal(suscripcion({ status: 'unpaid' }), ahora)).toMatchObject({ estado: 'cancelado', terminaEl: ahora });
  });

  it('canceled: cancelado cuando terminó', () => {
    const fila = aFilaLocal(suscripcion({ status: 'canceled', ended_at: segundos('2026-12-05T00:00:00Z') }), ahora);
    expect(fila).toMatchObject({ estado: 'cancelado', terminaEl: new Date('2026-12-05T00:00:00Z') });
  });

  it.each(['incomplete', 'incomplete_expired', 'paused'])('%s: gratuito, pero se guarda el id', (status) => {
    expect(aFilaLocal(suscripcion({ status }), ahora)).toMatchObject({ estado: 'gratuito', subscriptionId: 'sub_1' });
  });

  it('un estado que Stripe invente falla en voz alta en vez de dar o quitar acceso', () => {
    expect(() => aFilaLocal(suscripcion({ status: 'en_revision' }), ahora)).toThrow();
  });

  it('una suscripción sin ítems no se puede fechar', () => {
    expect(() => aFilaLocal(suscripcion({ status: 'active', items: { data: [] } }), ahora)).toThrow(/ningún ítem/);
  });
});

describe('elegirSuscripcion', () => {
  it('la activa gana a una cancelada más nueva', () => {
    const vieja = suscripcion({ id: 'sub_activa', status: 'active', created: 100 });
    const nueva = suscripcion({ id: 'sub_cancelada', status: 'canceled', created: 200 });
    expect(elegirSuscripcion([nueva, vieja])?.id).toBe('sub_activa');
  });

  it('entre dos del mismo estado gana la más reciente', () => {
    const a = suscripcion({ id: 'sub_a', status: 'canceled', created: 100 });
    const b = suscripcion({ id: 'sub_b', status: 'canceled', created: 200 });
    expect(elegirSuscripcion([a, b])?.id).toBe('sub_b');
  });

  it('sin suscripciones, ninguna', () => {
    expect(elegirSuscripcion([])).toBeNull();
  });
});
