import { describe, expect, it } from 'vitest';
import { DIAS_DE_GRACIA, puedeContratar, puedeUsar, Suscripcion, tieneAcceso } from './plan.ts';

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

  it('una suscripción impagada conserva el plan durante los días de gracia y luego solo vota', () => {
    const impagado = { estado: 'impagado', desde: ahora } as const;
    expect(puedeUsar(impagado, 'clasificarConIA', ahora)).toBe(true);
    const pasada = new Date(ahora.getTime() + DIAS_DE_GRACIA * 24 * 60 * 60 * 1000);
    expect(puedeUsar(impagado, 'votar', pasada)).toBe(true);
    expect(puedeUsar(impagado, 'clasificarConIA', pasada)).toBe(false);
  });
});

describe('tieneAcceso: un caso por estado', () => {
  const ahora = new Date('2026-12-01T12:00:00Z');
  const dia = 24 * 60 * 60 * 1000;
  const casos: { nombre: string; suscripcion: Suscripcion; esperado: boolean }[] = [
    { nombre: 'gratuito', suscripcion: { estado: 'gratuito' }, esperado: false },
    { nombre: 'pro', suscripcion: { estado: 'pro', renuevaEl: new Date(ahora.getTime() + 30 * dia) }, esperado: true },
    { nombre: 'cancelado con periodo por delante', suscripcion: { estado: 'cancelado', terminaEl: new Date(ahora.getTime() + dia) }, esperado: true },
    { nombre: 'cancelado y terminado', suscripcion: { estado: 'cancelado', terminaEl: new Date(ahora.getTime() - dia) }, esperado: false },
    { nombre: 'impagado dentro de la gracia', suscripcion: { estado: 'impagado', desde: new Date(ahora.getTime() - 2 * dia) }, esperado: true },
    { nombre: 'impagado fuera de la gracia', suscripcion: { estado: 'impagado', desde: new Date(ahora.getTime() - 4 * dia) }, esperado: false },
  ];
  it.each(casos)('$nombre', ({ suscripcion, esperado }) => {
    expect(tieneAcceso(suscripcion, ahora)).toBe(esperado);
  });
});

describe('puedeContratar: no se abre un segundo Checkout con una suscripción viva', () => {
  const ahora = new Date('2026-12-01T12:00:00Z');
  const dia = 24 * 60 * 60 * 1000;
  const casos: { nombre: string; suscripcion: Suscripcion; esperado: boolean }[] = [
    { nombre: 'gratuito', suscripcion: { estado: 'gratuito' }, esperado: true },
    { nombre: 'pro', suscripcion: { estado: 'pro', renuevaEl: new Date(ahora.getTime() + 30 * dia) }, esperado: false },
    { nombre: 'impagado, aunque ya no tenga acceso', suscripcion: { estado: 'impagado', desde: new Date(ahora.getTime() - 10 * dia) }, esperado: false },
    { nombre: 'cancelado con periodo por delante', suscripcion: { estado: 'cancelado', terminaEl: new Date(ahora.getTime() + dia) }, esperado: false },
    { nombre: 'cancelado y terminado', suscripcion: { estado: 'cancelado', terminaEl: new Date(ahora.getTime() - dia) }, esperado: true },
  ];
  it.each(casos)('$nombre', ({ suscripcion, esperado }) => {
    expect(puedeContratar(suscripcion, ahora)).toBe(esperado);
  });
});
