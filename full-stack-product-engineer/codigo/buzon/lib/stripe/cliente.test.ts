import { afterEach, describe, expect, it, vi } from 'vitest';
import { destinoSimulado } from './cliente.ts';

afterEach(() => vi.unstubAllEnvs());

describe('destinoSimulado: stripe-mock solo con una clave de pruebas', () => {
  it('sin STRIPE_MOCK_URL no desvía nada', () => {
    vi.stubEnv('STRIPE_MOCK_URL', '');
    expect(destinoSimulado('sk_test_ejemplo')).toBeUndefined();
  });

  it('con una clave de pruebas, sea secreta o restringida, apunta al servidor simulado', () => {
    vi.stubEnv('STRIPE_MOCK_URL', 'http://127.0.0.1:12111');
    expect(destinoSimulado('sk_test_ejemplo')).toEqual({ host: '127.0.0.1', port: 12111, protocol: 'http' });
    expect(destinoSimulado('rk_test_ejemplo')?.port).toBe(12111);
  });

  it('con una clave live no desvía aunque la variable esté puesta', () => {
    vi.stubEnv('STRIPE_MOCK_URL', 'http://127.0.0.1:12111');
    expect(destinoSimulado('sk_live_ejemplo')).toBeUndefined();
    expect(destinoSimulado('rk_live_ejemplo')).toBeUndefined();
  });
});
