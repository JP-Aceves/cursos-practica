import { PostHog } from 'posthog-node';
import type { NombreDeServidor, PropsDe } from './plan.ts';

// Lo que hace falta de PostHog: capturar y cerrar. Los tests ponen un doble.
export type ClienteServidor = Pick<PostHog, 'capture' | 'shutdown'>;

export type Config = {
  token: string | undefined;
  host: string;
  // En una Server Action o un Route Handler es `after` de `next/server`: corre tras responder.
  programar: (tarea: () => Promise<unknown>) => void;
  crear?: (token: string, host: string) => ClienteServidor;
};

// Cada instancia envía al momento (`flushAt: 1`, `flushInterval: 0`): una función sin servidor
// puede congelarse en cuanto responde. `shutdown()` espera a que salga lo que quede.
const crearPostHog = (token: string, host: string): ClienteServidor =>
  new PostHog(token, { host, flushAt: 1, flushInterval: 0 });

export function emisorDeServidor({ token, host, programar, crear = crearPostHog }: Config) {
  // Un hecho del negocio es de un equipo, no de una persona: el id es el del equipo y el evento
  // se manda sin perfil de persona (`$process_person_profile: false`).
  return function emitir<N extends NombreDeServidor>(equipoId: string, nombre: N, props: PropsDe<N>): void {
    if (!token) return;
    const cliente = crear(token, host);
    cliente.capture({
      distinctId: equipoId,
      event: nombre,
      properties: { ...props, $process_person_profile: false },
    });
    programar(() => cliente.shutdown());
  };
}
