import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../shared/database.types.ts';
import type { Rol } from '../shared/auth.ts';
import type { EstadoSugerencia } from '../shared/sugerencias.ts';
import type { Repositorio } from './repositorio.ts';
import { repositorioSupabase } from './repositorio-supabase.ts';

// Quién pide y desde qué equipo. Lo construye lib/dal.ts a partir de la sesión verificada;
// los tests lo construyen a mano con un cliente que ya inició sesión.
export type Contexto = {
  cliente: SupabaseClient<Database>;
  usuarioId: string;
  equipoId: string;
  rol: Rol;
};

export class ErrorPermiso extends Error {}

export type ServicioBuzon = Repositorio & { rol: Rol; equipoId: string };

// Primera red: el rol se comprueba aquí y da un error que se puede explicar. La segunda red es
// RLS, que decide igual aunque este código se equivoque.
export function servicioBuzon(contexto: Contexto): ServicioBuzon {
  const repo = repositorioSupabase(contexto.cliente, contexto.equipoId, contexto.usuarioId);

  function exigirAdmin(accion: string) {
    if (contexto.rol !== 'admin') throw new ErrorPermiso(`Solo el admin del equipo puede ${accion}.`);
  }

  return {
    ...repo,
    rol: contexto.rol,
    equipoId: contexto.equipoId,
    async cambiarEstado(id: string, estado: EstadoSugerencia) {
      exigirAdmin('clasificar sugerencias');
      return repo.cambiarEstado(id, estado);
    },
    async archivar(id: string) {
      exigirAdmin('archivar sugerencias');
      return repo.archivar(id);
    },
    async borrar(id: string) {
      exigirAdmin('borrar sugerencias');
      return repo.borrar(id);
    },
  };
}
