import { PostHog } from 'posthog-node';
import { afterEach, describe, expect, it } from 'vitest';
import { crearPosthogSimulado } from '../../scripts/posthog-simulado.ts';
import { distinctIdDeLasCookies } from './identidad.ts';
import { varianteDePrecios } from './variante.ts';

const abiertos: { cerrar: () => Promise<void> }[] = [];
afterEach(async () => {
  await Promise.all(abiertos.splice(0).map((s) => s.cerrar()));
});

async function conServidor(flags: Record<string, string | boolean>) {
  const simulado = await crearPosthogSimulado({ flags });
  abiertos.push(simulado);
  const cliente = new PostHog('phc_prueba', { host: simulado.url, flushAt: 1, flushInterval: 0 });
  return { simulado, cliente };
}

describe('varianteDePrecios', () => {
  it('devuelve la variante del flag y registra una exposición con la variante', async () => {
    const { simulado, cliente } = await conServidor({ 'precios-descripcion': 'test' });
    expect(await varianteDePrecios(cliente, 'persona-1')).toBe('test');
    await cliente.shutdown();
    const exposiciones = simulado.eventos.filter((e) => e.evento === '$feature_flag_called');
    expect(exposiciones).toHaveLength(1);
    expect(exposiciones[0]).toMatchObject({ distinctId: 'persona-1' });
    expect(exposiciones[0]?.propiedades).toMatchObject({ $feature_flag: 'precios-descripcion', $feature_flag_response: 'test' });
  });

  it('sin id no se llama a PostHog: ni petición ni exposición', async () => {
    const { simulado, cliente } = await conServidor({ 'precios-descripcion': 'test' });
    expect(await varianteDePrecios(cliente, null)).toBe('control');
    await cliente.shutdown();
    expect(simulado.peticiones).toHaveLength(0);
  });

  it('con PostHog caído, la página sigue con el control', async () => {
    const { simulado, cliente } = await conServidor({ 'precios-descripcion': 'test' });
    await simulado.cerrar();
    expect(await varianteDePrecios(cliente, 'persona-1')).toBe('control');
    await cliente.shutdown();
  });

  it('un flag que no existe es control', async () => {
    const { cliente } = await conServidor({});
    expect(await varianteDePrecios(cliente, 'persona-1')).toBe('control');
    await cliente.shutdown();
  });
});

describe('distinctIdDeLasCookies', () => {
  const valor = encodeURIComponent(JSON.stringify({ distinct_id: 'persona-1', $sesid: [1, 'x', 2] }));

  it('lee el distinct_id de la cookie del token', () => {
    expect(distinctIdDeLasCookies([{ name: 'ph_phc_prueba_posthog', value: valor }], 'phc_prueba')).toBe('persona-1');
  });

  it('sin la cookie, o con una de otro proyecto, no hay id', () => {
    expect(distinctIdDeLasCookies([], 'phc_prueba')).toBeNull();
    expect(distinctIdDeLasCookies([{ name: 'ph_phc_otro_posthog', value: valor }], 'phc_prueba')).toBeNull();
  });

  it('una cookie que no se puede leer no rompe nada', () => {
    expect(distinctIdDeLasCookies([{ name: 'ph_phc_prueba_posthog', value: '%E0%A4%A' }], 'phc_prueba')).toBeNull();
    expect(distinctIdDeLasCookies([{ name: 'ph_phc_prueba_posthog', value: '{}' }], 'phc_prueba')).toBeNull();
  });
});
