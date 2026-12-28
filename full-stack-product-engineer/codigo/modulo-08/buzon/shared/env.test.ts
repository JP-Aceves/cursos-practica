import { describe, expect, it } from 'vitest';
import { entornoServidor } from './env.ts';

const valido = {
  NEXT_PUBLIC_APP_URL: 'http://localhost:3000',
  NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:57321',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_ejemplo',
  SUPABASE_SECRET_KEY: 'sb_secret_ejemplo',
  STRIPE_SECRET_KEY: 'sk_test_ejemplo',
  STRIPE_PRICE_PRO: 'price_ejemplo',
  STRIPE_WEBHOOK_SECRET: 'whsec_ejemplo',
  FORMULARIOS_WEBHOOK_SECRET: 'whsec_ejemplo',
  ANTHROPIC_API_KEY: 'sk-ant-ejemplo',
  MODELO_IA: 'claude-haiku-5-5',
};

describe('entornoServidor', () => {
  it('devuelve las variables si están todas', () => {
    expect(entornoServidor(valido).STRIPE_SECRET_KEY).toBe('sk_test_ejemplo');
  });

  it('falla con el nombre de la variable que falta', () => {
    const sinClave = { ...valido, STRIPE_SECRET_KEY: undefined };
    expect(() => entornoServidor(sinClave)).toThrow(/STRIPE_SECRET_KEY/);
  });

  it('falla si una clave secreta tiene la forma de otra', () => {
    expect(() => entornoServidor({ ...valido, SUPABASE_SECRET_KEY: 'sb_publishable_x' })).toThrow(
      /SUPABASE_SECRET_KEY/,
    );
  });

  it('CRON_SECRET es opcional, pero si está pide 16 caracteres', () => {
    expect(entornoServidor(valido).CRON_SECRET).toBeUndefined();
    expect(() => entornoServidor({ ...valido, CRON_SECRET: 'corto' })).toThrow(/CRON_SECRET/);
  });

  it('acepta una clave restringida de Stripe y rechaza la publicable', () => {
    expect(entornoServidor({ ...valido, STRIPE_SECRET_KEY: 'rk_test_ejemplo' }).STRIPE_SECRET_KEY).toBe('rk_test_ejemplo');
    expect(() => entornoServidor({ ...valido, STRIPE_SECRET_KEY: 'pk_test_ejemplo' })).toThrow(/STRIPE_SECRET_KEY/);
  });
});
