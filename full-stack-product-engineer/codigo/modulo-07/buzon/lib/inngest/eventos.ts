import { Inngest, eventType } from 'inngest';
import * as z from 'zod';

export const inngest = new Inngest({ id: 'buzon' });

// Un evento por cosa que pasó, con el esquema de lo que lleva.
export const sugerenciaCreada = eventType('sugerencia/creada', {
  schema: z.object({ sugerenciaId: z.uuid(), equipoId: z.uuid() }),
});

// Quien lo publica no manda datos: la reconciliación mira a todos los equipos. Lo publica cada noche el
// cron de Vercel (`app/api/cron/reconciliar`); para probarlo, también a mano.
export const reconciliacionPedida = eventType('stripe/reconciliacion.pedida', {
  schema: z.object({}),
});

export type DatosSugerenciaCreada = { sugerenciaId: string; equipoId: string };

export type Motivo = 'alta' | 'peticion';

// El `id` del evento es la clave de idempotencia de Inngest: el alta de una sugerencia da un
// solo evento en 24 horas, aunque se publique dos veces (un reintento del webhook). Una
// petición de volver a clasificar usa otro id, con el minuto, para que un doble clic no la repita.
export async function publicarSugerenciaCreada(datos: DatosSugerenciaCreada, motivo: Motivo = 'alta'): Promise<void> {
  const id =
    motivo === 'alta'
      ? `sugerencia-creada-${datos.sugerenciaId}`
      : `sugerencia-clasificar-${datos.sugerenciaId}-${Math.floor(Date.now() / 60_000)}`;
  await inngest.send(sugerenciaCreada.create(datos, { id }));
}
