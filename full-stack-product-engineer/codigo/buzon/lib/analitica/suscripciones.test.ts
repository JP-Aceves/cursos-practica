import { describe, expect, it } from 'vitest';
import { eventoDeTransicion } from './suscripciones.ts';

describe('eventoDeTransicion', () => {
  it('de gratuito a pro empieza una suscripción', () => {
    expect(eventoDeTransicion('gratuito', 'pro')).toEqual({
      nombre: 'subscription_started',
      props: { plan: 'pro', from_status: 'gratuito' },
    });
  });

  it('volver a pro desde cancelado se distingue por from_status', () => {
    expect(eventoDeTransicion('cancelado', 'pro')?.props).toEqual({ plan: 'pro', from_status: 'cancelado' });
  });

  it('una fila sin estado anterior cuenta como venir de gratuito', () => {
    expect(eventoDeTransicion(null, 'pro')?.props).toEqual({ plan: 'pro', from_status: 'gratuito' });
  });

  it('de pro a cancelado, o de impagado a cancelado, es una cancelación', () => {
    expect(eventoDeTransicion('pro', 'cancelado')?.nombre).toBe('subscription_canceled');
    expect(eventoDeTransicion('impagado', 'cancelado')?.nombre).toBe('subscription_canceled');
  });

  it('un cobro recuperado, un impago o quedarse igual no emiten nada', () => {
    expect(eventoDeTransicion('impagado', 'pro')).toBeNull();
    expect(eventoDeTransicion('pro', 'impagado')).toBeNull();
    expect(eventoDeTransicion('pro', 'pro')).toBeNull();
    expect(eventoDeTransicion('gratuito', 'gratuito')).toBeNull();
  });
});
