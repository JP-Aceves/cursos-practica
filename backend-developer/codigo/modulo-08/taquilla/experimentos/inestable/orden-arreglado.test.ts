import { beforeEach, describe, expect, it } from 'vitest';

// Cada test parte de un carrito vacío: el orden ya no importa.
describe('carrito', () => {
  let lineas: string[];
  beforeEach(() => { lineas = []; });
  it('añade una entrada', () => {
    lineas.push('Concierto');
    expect(lineas).toHaveLength(1);
  });
  it('con una entrada añadida, el carrito la tiene', () => {
    lineas.push('Concierto');
    expect(lineas).toEqual(['Concierto']);
  });
});
