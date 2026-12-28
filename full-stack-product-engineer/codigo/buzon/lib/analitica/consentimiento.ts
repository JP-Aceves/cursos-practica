import posthog from 'posthog-js';

export type Consentimiento = 'granted' | 'denied' | 'pending';

// Un almacén mínimo para que el banner y quien identifica se enteren a la vez de lo que se decide.
const oyentes = new Set<() => void>();
let reabierto = false;
const avisar = () => oyentes.forEach((oyente) => oyente());

export function suscribirse(oyente: () => void): () => void {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}

// El estado que lee el banner: «pending» también cuando la persona pidió cambiar su elección.
export function estadoActual(): Consentimiento {
  return reabierto ? 'pending' : posthog.get_explicit_consent_status();
}

export function decidir(acepta: boolean): void {
  if (acepta) posthog.opt_in_capturing();
  else posthog.opt_out_capturing();
  reabierto = false;
  avisar();
}

// El enlace «Configurar cookies» del pie: retirar el consentimiento es tan fácil como darlo.
export function reabrir(): void {
  reabierto = true;
  avisar();
}
