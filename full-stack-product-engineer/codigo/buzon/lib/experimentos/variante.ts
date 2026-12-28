import type { PostHog } from 'posthog-node';

export const FLAG_DESCRIPCION = 'precios-descripcion';
export type Variante = 'control' | 'test';

// Lo que hace falta de PostHog: evaluar los flags de una persona y cerrar.
export type ClienteDeFlags = Pick<PostHog, 'evaluateFlags' | 'shutdown'>;

// Evalúa en el servidor, con el mismo id que el navegador: la página llega ya con la variante y no
// parpadea. Sin id (no aceptó las cookies) o si PostHog falla, es `control`: un experimento caído
// no puede romper la página de precios. Leer el flag con `getFlag` es lo que registra la exposición.
export async function varianteDePrecios(cliente: ClienteDeFlags, distinctId: string | null): Promise<Variante> {
  if (!distinctId) return 'control';
  try {
    const flags = await cliente.evaluateFlags(distinctId, { flagKeys: [FLAG_DESCRIPCION] });
    return flags.getFlag(FLAG_DESCRIPCION) === 'test' ? 'test' : 'control';
  } catch {
    return 'control';
  }
}
