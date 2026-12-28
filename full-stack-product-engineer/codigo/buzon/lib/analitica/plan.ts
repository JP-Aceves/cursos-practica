// El plan de eventos del Buzón: la única lista de nombres que existe. Un evento que no está aquí no
// compila, ni en el navegador ni en el servidor. Las propiedades usan `is_` y `has_` para los booleanos.
export type PropsPorEvento = {
  team_created: Record<string, never>;
  suggestion_created: { source: 'app'; has_labels: boolean };
  suggestion_triaged: { new_status: 'planificada' | 'descartada' };
  checkout_started: { plan: 'pro' };
  subscription_started: { plan: 'pro'; from_status: 'gratuito' | 'cancelado' | 'impagado' };
  subscription_canceled: { plan: 'pro' };
};

export type NombreEvento = keyof PropsPorEvento;
export type PropsDe<N extends NombreEvento> = PropsPorEvento[N];

// Quién emite cada evento. El `satisfies` obliga a decidirlo para cada nombre nuevo.
export const ORIGEN = {
  team_created: 'servidor',
  suggestion_created: 'servidor',
  suggestion_triaged: 'servidor',
  checkout_started: 'cliente',
  subscription_started: 'servidor',
  subscription_canceled: 'servidor',
} as const satisfies Record<NombreEvento, 'cliente' | 'servidor'>;

type Con<O extends 'cliente' | 'servidor'> = {
  [N in NombreEvento]: (typeof ORIGEN)[N] extends O ? N : never;
}[NombreEvento];

export type NombreDeCliente = Con<'cliente'>;
export type NombreDeServidor = Con<'servidor'>;

export const NOMBRES = Object.keys(ORIGEN) as NombreEvento[];
