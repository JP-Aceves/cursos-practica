import { describe, expect, it } from 'vitest';
import { NOMBRES, ORIGEN } from './plan.ts';

// Objeto y acción en pasado, en minúsculas y con guiones bajos: `objeto_accion`.
const PATRON = /^[a-z]+(_[a-z]+)*_(created|triaged|started|canceled)$/;

describe('el plan de eventos', () => {
  it('cada nombre sigue el patrón objeto_accion en snake_case', () => {
    for (const nombre of NOMBRES) expect(nombre, nombre).toMatch(PATRON);
  });

  it('ningún nombre lleva datos dentro: los datos van en las propiedades', () => {
    for (const nombre of NOMBRES) expect(nombre).not.toMatch(/\d|[A-F0-9]{8}-/i);
  });

  it('los eventos de dinero y de equipo salen del servidor', () => {
    expect(ORIGEN.subscription_started).toBe('servidor');
    expect(ORIGEN.subscription_canceled).toBe('servidor');
    expect(ORIGEN.team_created).toBe('servidor');
  });

  it('no hay más de seis para empezar', () => {
    expect(NOMBRES.length).toBeLessThanOrEqual(6);
  });
});
