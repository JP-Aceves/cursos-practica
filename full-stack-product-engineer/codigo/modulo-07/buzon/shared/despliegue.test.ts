import { describe, expect, it } from 'vitest';
import { comprobarDespliegue, entornoDeDespliegue } from './despliegue.ts';

const produccion = {
  VERCEL_ENV: 'production',
  STRIPE_SECRET_KEY: 'sk_live_ejemplo',
  CRON_SECRET: 'una-cadena-aleatoria-larga',
  NEXT_PUBLIC_APP_URL: 'https://buzon.example',
  NEXT_PUBLIC_SUPABASE_URL: 'https://abcd.supabase.co',
};

describe('entornoDeDespliegue', () => {
  it('sin VERCEL_ENV es desarrollo', () => {
    expect(entornoDeDespliegue({})).toBe('development');
  });

  it('lee preview y production', () => {
    expect(entornoDeDespliegue({ VERCEL_ENV: 'preview' })).toBe('preview');
    expect(entornoDeDespliegue({ VERCEL_ENV: 'production' })).toBe('production');
  });
});

describe('comprobarDespliegue', () => {
  it('Production con claves live y su cron es válida', () => {
    expect(() => comprobarDespliegue(produccion)).not.toThrow();
  });

  it('una clave live en Preview es un error', () => {
    expect(() => comprobarDespliegue({ ...produccion, VERCEL_ENV: 'preview' })).toThrow(/clave live en preview/);
  });

  it('una clave de test en Preview vale', () => {
    expect(() =>
      comprobarDespliegue({ VERCEL_ENV: 'preview', STRIPE_SECRET_KEY: 'sk_test_ejemplo' }),
    ).not.toThrow();
  });

  it('Production sin CRON_SECRET es un error', () => {
    expect(() => comprobarDespliegue({ ...produccion, CRON_SECRET: undefined })).toThrow(/CRON_SECRET/);
  });

  it('Production con STRIPE_MOCK_URL es un error', () => {
    const origen = { ...produccion, STRIPE_SECRET_KEY: 'sk_test_ejemplo', STRIPE_MOCK_URL: 'http://127.0.0.1:12111' };
    expect(() => comprobarDespliegue(origen)).toThrow(/STRIPE_MOCK_URL/);
  });

  it('Production con la base local es un error', () => {
    const origen = { ...produccion, NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:58321' };
    expect(() => comprobarDespliegue(origen)).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
  });

  it('el mensaje junta todos los problemas', () => {
    const origen = { ...produccion, CRON_SECRET: undefined, NEXT_PUBLIC_APP_URL: 'http://localhost:3000' };
    expect(() => comprobarDespliegue(origen)).toThrow(/CRON_SECRET[\s\S]*NEXT_PUBLIC_APP_URL/);
  });
});
