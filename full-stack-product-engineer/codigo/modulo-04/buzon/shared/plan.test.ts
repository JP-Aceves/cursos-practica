import { describe, expect, it } from 'vitest';
import { puedeUsar, Suscripcion } from './plan.ts';

describe('Suscripcion', () => {
  it('acepta un plan pro válido y devuelve la fecha como Date', () => {
    const resultado = Suscripcion.safeParse({ estado: 'pro', renuevaEl: '2026-12-01T10:00:00Z' });
    expect(resultado.success).toBe(true);
    if (resultado.success && resultado.data.estado === 'pro') {
      expect(resultado.data.renuevaEl).toEqual(new Date('2026-12-01T10:00:00Z'));
    }
  });

  it('rechaza una fecha mal escrita y dice en qué campo', () => {
    const resultado = Suscripcion.safeParse({ estado: 'pro', renuevaEl: '2026-12-01' });
    expect(resultado.success).toBe(false);
    if (!resultado.success) {
      expect(resultado.error.issues[0]?.path).toEqual(['renuevaEl']);
    }
  });

  it('rechaza un estado desconocido', () => {
    const resultado = Suscripcion.safeParse({ estado: 'vip' });
    expect(resultado.success).toBe(false);
    if (!resultado.success) {
      expect(resultado.error.issues[0]?.path).toEqual(['estado']);
    }
  });
});

describe('puedeUsar', () => {
  const ahora = new Date('2026-12-01T00:00:00Z');
  const terminaEl = new Date('2026-12-31T00:00:00Z');

  it('el plan gratuito solo vota', () => {
    expect(puedeUsar({ estado: 'gratuito' }, 'votar', ahora)).toBe(true);
    expect(puedeUsar({ estado: 'gratuito' }, 'exportar', ahora)).toBe(false);
  });

  it('el plan pro lo usa todo', () => {
    const pro = { estado: 'pro', renuevaEl: terminaEl } as const;
    expect(puedeUsar(pro, 'clasificarConIA', ahora)).toBe(true);
  });

  it('una suscripción cancelada conserva el acceso hasta terminaEl', () => {
    const cancelado = { estado: 'cancelado', terminaEl } as const;
    expect(puedeUsar(cancelado, 'exportar', ahora)).toBe(true);
    expect(puedeUsar(cancelado, 'exportar', new Date('2027-01-01T00:00:00Z'))).toBe(false);
  });

  it('una suscripción impagada solo vota', () => {
    const impagado = { estado: 'impagado', desde: ahora } as const;
    expect(puedeUsar(impagado, 'votar', ahora)).toBe(true);
    expect(puedeUsar(impagado, 'clasificarConIA', ahora)).toBe(false);
  });
});
