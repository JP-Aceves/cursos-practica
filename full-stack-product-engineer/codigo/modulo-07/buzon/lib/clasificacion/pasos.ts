import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../shared/database.types.ts';
import { puedeUsar } from '../../shared/plan.ts';
import type { Clasificacion } from '../../shared/sugerencias.ts';
import { suscripcionDeFila } from '../supabase/suscripcion.ts';

type Cliente = SupabaseClient<Database>;

export class ErrorClasificacion extends Error {}

// Lo que el trabajo necesita para decidir: el título y si el plan del equipo lo permite.
// Devuelve solo datos planos: el resultado de un paso se guarda como JSON.
export async function leerParaClasificar(admin: Cliente, sugerenciaId: string, ahora = new Date()) {
  const { data: sugerencia, error } = await admin
    .from('sugerencias')
    .select('titulo, team_id')
    .eq('id', sugerenciaId)
    .maybeSingle();
  if (error) throw new ErrorClasificacion(`leer la sugerencia: ${error.message}`, { cause: error });
  if (sugerencia === null) return null;

  const { data: fila, error: errorPlan } = await admin
    .from('subscriptions')
    .select('*')
    .eq('team_id', sugerencia.team_id)
    .maybeSingle();
  if (errorPlan) throw new ErrorClasificacion(`leer la suscripción: ${errorPlan.message}`, { cause: errorPlan });
  const permitido = fila !== null && puedeUsar(suscripcionDeFila(fila), 'clasificarConIA', ahora);
  return { titulo: sugerencia.titulo, equipoId: sugerencia.team_id, permitido };
}

// Guardar dos veces lo mismo deja la misma fila: el paso se puede repetir sin daño.
export async function guardarClasificacion(admin: Cliente, sugerenciaId: string, clasificacion: Clasificacion) {
  const { error } = await admin
    .from('sugerencias')
    .update({
      categoria: clasificacion.categoria,
      urgencia: clasificacion.urgencia,
      resumen_ia: clasificacion.resumen,
      clasificada_at: new Date().toISOString(),
    })
    .eq('id', sugerenciaId);
  if (error) throw new ErrorClasificacion(`guardar la clasificación: ${error.message}`, { cause: error });
}

// Llamadas al modelo de un equipo desde las 00:00 UTC de hoy: el tope diario se cuenta aquí.
export async function usosDeHoy(admin: Cliente, equipoId: string, ahora = new Date()) {
  const desde = `${ahora.toISOString().slice(0, 10)}T00:00:00Z`;
  const { count, error } = await admin
    .from('usos_ia')
    .select('*', { count: 'exact', head: true })
    .eq('team_id', equipoId)
    .gte('created_at', desde);
  if (error) throw new ErrorClasificacion(`contar los usos: ${error.message}`, { cause: error });
  return count ?? 0;
}

// `ejecucion` es única: repetir el paso no suma dos usos de la misma llamada.
export async function anotarUso(
  admin: Cliente,
  uso: { equipoId: string; sugerenciaId: string; ejecucion: string; tokens: { entrada: number; salida: number } },
) {
  const { error } = await admin.from('usos_ia').upsert(
    {
      team_id: uso.equipoId,
      sugerencia_id: uso.sugerenciaId,
      ejecucion: uso.ejecucion,
      tokens_entrada: uso.tokens.entrada,
      tokens_salida: uso.tokens.salida,
    },
    { onConflict: 'ejecucion', ignoreDuplicates: true },
  );
  if (error) throw new ErrorClasificacion(`anotar el uso: ${error.message}`, { cause: error });
}
