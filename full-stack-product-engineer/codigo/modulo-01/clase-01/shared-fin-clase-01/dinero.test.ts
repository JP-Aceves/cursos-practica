import { describe, expect, it } from 'vitest';
import { aplicarPorcentaje, formatearEuros, sumarCentimos } from './dinero.ts';

describe('dinero', () => {
  it('suma céntimos sin error de coma flotante', () => {
    expect(sumarCentimos([10, 20])).toBe(30);
  });

  it('redondea el medio céntimo hacia arriba, siempre igual', () => {
    expect(aplicarPorcentaje(50, 5)).toBe(3); // 2,5 céntimos
    expect(aplicarPorcentaje(1005, 21)).toBe(211); // 211,05 céntimos
  });

  it('formatea en euros al estilo español', () => {
    expect(formatearEuros(1999).replace(/ /g, ' ')).toBe('19,99 €');
  });
});
