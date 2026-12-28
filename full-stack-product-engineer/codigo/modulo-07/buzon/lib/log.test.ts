import { afterEach, describe, expect, it, vi } from 'vitest';
import { log } from './log.ts';

afterEach(() => vi.restoreAllMocks());

describe('log', () => {
  it('info y warn van a stdout; error, a stderr', () => {
    const salida = vi.spyOn(console, 'log').mockImplementation(() => {});
    const errores = vi.spyOn(console, 'error').mockImplementation(() => {});
    log('info', 'a');
    log('warn', 'b');
    log('error', 'c');
    expect(salida).toHaveBeenCalledTimes(2);
    expect(errores).toHaveBeenCalledTimes(1);
  });

  it('escribe una línea JSON con nivel, evento y fecha', () => {
    const salida = vi.spyOn(console, 'log').mockImplementation(() => {});
    log('info', 'cron_reconciliar', { revisados: 3 });
    const linea = JSON.parse(String(salida.mock.calls[0]?.[0]));
    expect(linea).toMatchObject({ nivel: 'info', evento: 'cron_reconciliar', revisados: 3 });
    expect(new Date(linea.ts).toISOString()).toBe(linea.ts);
  });

  it('oculta cabeceras y claves, también anidadas', () => {
    const salida = vi.spyOn(console, 'log').mockImplementation(() => {});
    log('info', 'peticion', { cabeceras: { authorization: 'Bearer abc', accept: 'json' }, stripeSecretKey: 'sk_x' });
    const linea = String(salida.mock.calls[0]?.[0]);
    expect(linea).not.toContain('Bearer abc');
    expect(linea).not.toContain('sk_x');
    expect(linea).toContain('"accept":"json"');
  });
});
