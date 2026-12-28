import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../shared/database.types.ts';
import type { Sincronizacion } from '../stripe/sincronizar.ts';
import { equipoDelCliente } from '../stripe/clientes.ts';
import type { emisorDeServidor } from './servidor.ts';
import { eventoDeTransicion } from './suscripciones.ts';

type Emitir = ReturnType<typeof emisorDeServidor>;

export type Dependencias = {
  admin: SupabaseClient<Database>;
  emitir: Emitir;
};

// Solo un cambio que la base aplicó ahora emite un evento. `repetido` (Stripe reintentó), `obsoleto`
// y `desconocido` no: por eso un reintento de Stripe no duplica `subscription_started`.
export function avisoDeCambio({ admin, emitir }: Dependencias) {
  return async function avisar(customerId: string, cambio: Sincronizacion): Promise<void> {
    if (cambio.resultado !== 'aplicado') return;
    const transicion = eventoDeTransicion(cambio.estadoAnterior, cambio.estado);
    if (!transicion) return;
    const equipoId = await equipoDelCliente(admin, customerId);
    if (!equipoId) return;
    // `Transicion` es una unión: cada rama lleva sus propiedades, y `emitir` las exige por nombre.
    if (transicion.nombre === 'subscription_started') emitir(equipoId, transicion.nombre, transicion.props);
    else emitir(equipoId, transicion.nombre, transicion.props);
  };
}
