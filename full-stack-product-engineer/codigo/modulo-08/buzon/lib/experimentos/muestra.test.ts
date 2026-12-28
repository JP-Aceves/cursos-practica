import { describe, expect, it } from 'vitest';
import { efectoDetectable, muestraPorVariante, semanasNecesarias } from './muestra.ts';

describe('muestraPorVariante', () => {
  it('con un 5 % de conversión y una mejora del 10 % relativo hacen falta 30.400 usuarios por variante', () => {
    expect(muestraPorVariante(0.05, 0.1)).toBe(30_400);
  });

  it('detectar la mitad de efecto cuesta cuatro veces más muestra', () => {
    expect(muestraPorVariante(0.05, 0.05)).toBe(4 * muestraPorVariante(0.05, 0.1));
  });

  it('rechaza una conversión fuera de (0, 1) y una mejora que no es positiva', () => {
    expect(() => muestraPorVariante(0, 0.1)).toThrow(RangeError);
    expect(() => muestraPorVariante(1.2, 0.1)).toThrow(RangeError);
    expect(() => muestraPorVariante(0.05, 0)).toThrow(RangeError);
  });
});

describe('efectoDetectable', () => {
  it('con 600 usuarios por variante solo se ve una mejora de más del 70 % relativo', () => {
    expect(efectoDetectable(0.05, 600)).toBeCloseTo(0.712, 3);
  });

  it('es la inversa de muestraPorVariante', () => {
    expect(efectoDetectable(0.05, muestraPorVariante(0.05, 0.1))).toBeCloseTo(0.1, 3);
  });
});

describe('semanasNecesarias', () => {
  it('con 300 altas a la semana, 30.400 por variante son unas 203 semanas', () => {
    expect(semanasNecesarias(0.05, 0.1, 300)).toBeCloseTo(202.67, 2);
  });
});
