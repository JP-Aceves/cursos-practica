import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { conReintento } from '../src/reintento.ts';

const falla = (code: string) =>
  Object.assign(new Error('simulado'), { code });

beforeEach(() => {
  // El reloj lo mueve el test, no el tiempo
  vi.useFakeTimers();
  // Sin azar: la espera es 2^intento * 10 ms (20 ms, 40 ms…)
  vi.spyOn(Math, 'random').mockReturnValue(0.5);
});
afterEach(() => vi.useRealTimers());

describe('conReintento', () => {
  it('reintenta un 40001 dos veces y confirma a la tercera', async () => {
    const operacion = vi.fn()
      .mockRejectedValueOnce(falla('40001'))
      .mockRejectedValueOnce(falla('40001'))
      .mockResolvedValue('confirmada');
    const resultado = conReintento(operacion);
    await vi.advanceTimersByTimeAsync(20 + 40); // las dos esperas
    await expect(resultado).resolves.toBe('confirmada');
    expect(operacion).toHaveBeenCalledTimes(3);
  });

  it('espera más cada vez: 20 ms y después 40 ms', async () => {
    const operacion = vi.fn()
      .mockRejectedValueOnce(falla('40P01'))
      .mockRejectedValueOnce(falla('40P01'))
      .mockResolvedValue('ok');
    const resultado = conReintento(operacion);
    await vi.advanceTimersByTimeAsync(19);
    expect(operacion).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(operacion).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(40);
    await expect(resultado).resolves.toBe('ok');
  });

  it('un 23505 no se reintenta', async () => {
    const operacion = vi.fn().mockRejectedValue(falla('23505'));
    await expect(conReintento(operacion)).rejects.toMatchObject({
      code: '23505',
    });
    expect(operacion).toHaveBeenCalledTimes(1);
  });

  it('se rinde al llegar al máximo de intentos', async () => {
    const operacion = vi.fn().mockRejectedValue(falla('40P01'));
    const resultado = conReintento(operacion, 3);
    const rechazo = expect(resultado).rejects.toMatchObject({
      code: '40P01',
    });
    await vi.advanceTimersByTimeAsync(20 + 40);
    await rechazo;
    expect(operacion).toHaveBeenCalledTimes(3);
  });
});
