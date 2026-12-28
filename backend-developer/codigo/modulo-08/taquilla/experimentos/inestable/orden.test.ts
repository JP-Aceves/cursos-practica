import { describe, expect, it } from 'vitest';

// Dos tests que dependen del orden: el segundo usa lo que dejó el primero.
describe('carrito', () => {
  const lineas: string[] = [];
  it('añade una entrada', () => {
    lineas.push('Concierto');
    expect(lineas).toHaveLength(1);
  });
  it('la entrada añadida sigue en el carrito', () => {
    expect(lineas).toEqual(['Concierto']);
  });
});
