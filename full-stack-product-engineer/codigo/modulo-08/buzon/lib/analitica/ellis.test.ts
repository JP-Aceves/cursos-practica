import { describe, expect, it } from 'vitest';
import { puntuacionEllis, type Respuesta } from './ellis.ts';

const veces = (n: number, r: Respuesta): Respuesta[] => Array.from({ length: n }, () => r);

describe('puntuacionEllis', () => {
  it('con 17 «muy decepcionado» de 40 supera el 40 %', () => {
    const r = puntuacionEllis([...veces(17, 'muy-decepcionado'), ...veces(13, 'algo-decepcionado'), ...veces(10, 'nada-decepcionado')]);
    expect(r).toMatchObject({ total: 40, muy: 17, porcentaje: 42.5, orientativo: true, superaUmbral: true });
  });

  it('con 15 de 40 no llega', () => {
    const r = puntuacionEllis([...veces(15, 'muy-decepcionado'), ...veces(25, 'nada-decepcionado')]);
    expect(r.superaUmbral).toBe(false);
  });

  it('con cuatro respuestas, aunque todas sean «muy», no es una señal', () => {
    const r = puntuacionEllis(veces(4, 'muy-decepcionado'));
    expect(r).toMatchObject({ porcentaje: 100, orientativo: false, superaUmbral: false });
  });

  it('sin respuestas lanza un error en vez de dividir entre cero', () => {
    expect(() => puntuacionEllis([])).toThrow(RangeError);
  });
});
