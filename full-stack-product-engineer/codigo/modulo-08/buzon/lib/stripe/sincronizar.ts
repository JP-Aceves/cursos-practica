import type { SupabaseClient } from '@supabase/supabase-js';
import * as z from 'zod';
import type { Database } from '../../shared/database.types.ts';
import { aFilaLocal, elegirSuscripcion, type FilaSuscripcion, type Instantanea } from './estado.ts';

export const Resultado = z.enum(['aplicado', 'repetido', 'obsoleto', 'desconocido']);
export type Resultado = z.infer<typeof Resultado>;

// El evento que provoca la sincronización. La reconciliación no tiene: llama sin él.
export type Origen = { id: string; tipo: string };

export type Dependencias = {
  // Lo que Stripe dice ahora de ese cliente. Devuelve todas sus suscripciones, también las terminadas.
  listarSuscripciones: (customerId: string) => Promise<Instantanea[]>;
  admin: SupabaseClient<Database>;
  ahora?: () => Date;
};

// `estado` es el que Stripe dice ahora, traducido; `estadoAnterior`, el que había en la base.
export type Sincronizacion = { resultado: Resultado; estadoAnterior: string | null; estado: FilaSuscripcion['estado'] };

export function crearSincronizador({ listarSuscripciones, admin, ahora = () => new Date() }: Dependencias) {
  return async function sincronizarCliente(customerId: string, origen?: Origen): Promise<Sincronizacion> {
    // La hora se toma antes de preguntar: si dos sincronizaciones se cruzan, gana la que preguntó después.
    const preguntadoEn = ahora();
    const fila = aFilaLocal(elegirSuscripcion(await listarSuscripciones(customerId)), preguntadoEn);

    const { data, error } = await admin.rpc('aplicar_suscripcion_de_stripe', {
      p_customer_id: customerId,
      p_estado: fila.estado,
      p_visto_at: preguntadoEn.toISOString(),
      // Los parámetros opcionales de la función SQL se omiten con `undefined`, no con `null`.
      p_subscription_id: fila.subscriptionId ?? undefined,
      p_renueva_el: fila.renuevaEl?.toISOString(),
      p_termina_el: fila.terminaEl?.toISOString(),
      p_impago_desde: fila.impagoDesde?.toISOString(),
      p_evento_id: origen?.id,
      p_tipo: origen?.tipo,
    });
    if (error) throw new Error(`aplicar la suscripción: ${error.message}`, { cause: error });
    const primera = data[0];
    return { resultado: Resultado.parse(primera?.resultado), estadoAnterior: primera?.estado_anterior ?? null, estado: fila.estado };
  };
}
