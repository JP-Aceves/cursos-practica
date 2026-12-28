import 'server-only';
import { Suscripcion } from '../shared/plan.ts';
import { contextoActual } from './dal.ts';
import { suscripcionDeFila } from './supabase/suscripcion.ts';

// Lee la suscripción del equipo con la sesión del usuario: RLS decide, no este código.
export async function suscripcionActual(): Promise<Suscripcion> {
  const { cliente, equipoId } = await contextoActual();
  const { data, error } = await cliente.from('subscriptions').select('*').eq('team_id', equipoId).single();
  if (error) throw new Error('No se pudo leer la suscripción', { cause: error });
  return suscripcionDeFila(data);
}
