import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { contextoActual } from './dal.ts';
import { clienteAdmin } from './supabase/admin.ts';

export const etiquetaResumen = (equipoId: string) => `resumen-${equipoId}`;

// No se exporta: quien la llama debe pasar por `resumenDelEquipo`, que saca el equipo de la sesión.
// Con la clave secreta no hay RLS, así que el filtro `team_id` es la única barrera.
async function contarDelEquipo(equipoId: string) {
  'use cache';
  cacheLife('minutes');
  cacheTag(etiquetaResumen(equipoId));

  const supabase = clienteAdmin();
  const base = () =>
    supabase
      .from('sugerencias')
      .select('*', { count: 'exact', head: true })
      .eq('team_id', equipoId)
      .eq('archivada', false);
  const [total, nuevas] = await Promise.all([base(), base().eq('estado', 'nueva')]);
  if (total.error || nuevas.error) throw new Error('No se pudo contar las sugerencias');
  return { total: total.count ?? 0, nuevas: nuevas.count ?? 0 };
}

export async function resumenDelEquipo() {
  const { equipoId } = await contextoActual();
  return contarDelEquipo(equipoId);
}
