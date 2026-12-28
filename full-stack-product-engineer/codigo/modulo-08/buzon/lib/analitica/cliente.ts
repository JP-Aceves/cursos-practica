import posthog from 'posthog-js';
import type { NombreDeCliente, PropsDe } from './plan.ts';

// La única puerta del navegador: solo acepta eventos del plan cuyo origen es `cliente`.
export function track<N extends NombreDeCliente>(nombre: N, props: PropsDe<N>): void {
  posthog.capture(nombre, props);
}

// Tras entrar: el id de Supabase, que no cambia, y ningún dato personal como propiedad.
export function identificar(usuarioId: string): void {
  posthog.identify(usuarioId);
}

// Al salir: el siguiente que use este navegador no hereda la identidad. `reset()` también borra la
// elección de cookies, que es del navegador y no de la cuenta: se vuelve a guardar justo después.
export function olvidar(): void {
  const consentimiento = posthog.get_explicit_consent_status();
  posthog.reset();
  if (consentimiento === 'granted') posthog.opt_in_capturing();
  if (consentimiento === 'denied') posthog.opt_out_capturing();
}
