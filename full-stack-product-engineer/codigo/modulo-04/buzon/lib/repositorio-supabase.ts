import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../shared/database.types.ts';
import { filaASugerencia } from '../shared/filas.ts';
import type { EstadoSugerencia, NuevaSugerencia } from '../shared/sugerencias.ts';
import { ErrorRepositorio, TAMANO_PAGINA, type Filtro, type Repositorio } from './repositorio.ts';

type Cliente = SupabaseClient<Database>;

// Cada consulta va con el JWT de quien pide: la base decide qué filas ve y cuáles escribe.
// `equipoId` es el equipo activo de la pantalla, una decisión de interfaz: si alguien pone
// el de otro equipo, RLS devuelve cero filas y rechaza la escritura.
export function repositorioSupabase(supabase: Cliente, equipoId: string, usuarioId: string): Repositorio {
  function fallar(accion: string, error: { message: string }): never {
    throw new ErrorRepositorio(`${accion}: ${error.message}`, { cause: error });
  }

  async function leerUna(id: string) {
    const { data, error } = await supabase
      .from('sugerencias_con_votos')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) fallar('leer la sugerencia', error);
    return data === null ? null : filaASugerencia(data);
  }

  async function exigir(id: string) {
    const una = await leerUna(id);
    if (una === null) throw new ErrorRepositorio('La sugerencia no existe o no es de tu equipo');
    return una;
  }

  return {
    async listar(filtro: Filtro) {
      let consulta = supabase
        .from('sugerencias_con_votos')
        .select('*')
        .eq('team_id', equipoId)
        .eq('archivada', filtro.archivadas);
      if (filtro.estado !== 'todas') consulta = consulta.eq('estado', filtro.estado);
      const texto = filtro.q.trim().replace(/[\\%_]/g, '\\$&'); // el texto buscado no es un patrón
      if (texto !== '') consulta = consulta.ilike('titulo', `%${texto}%`);
      // Orden total y estable (votos, fecha, id): sin desempate, una fila puede salir en dos páginas.
      // Se pide una fila de más para saber si hay página siguiente sin contar toda la tabla.
      const desde = (filtro.pagina - 1) * TAMANO_PAGINA;
      const { data, error } = await consulta
        .order('votos', { ascending: false })
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(desde, desde + TAMANO_PAGINA);
      if (error) fallar('listar', error);
      return { filas: data.slice(0, TAMANO_PAGINA).map(filaASugerencia), hayMas: data.length > TAMANO_PAGINA };
    },

    obtener: leerUna,

    async crear(datos: NuevaSugerencia) {
      const { data, error } = await supabase
        .from('sugerencias')
        .insert({ team_id: equipoId, autor_id: usuarioId, titulo: datos.titulo, etiquetas: datos.etiquetas })
        .select('id')
        .single();
      if (error) fallar('crear', error);
      return exigir(data.id);
    },

    async votar(id: string) {
      const { error } = await supabase.from('votos').insert({ sugerencia_id: id, user_id: usuarioId });
      // 23505: ya habías votado. Votar dos veces deja el mismo resultado que votar una.
      if (error && error.code !== '23505') fallar('votar', error);
      return exigir(id);
    },

    async cambiarEstado(id: string, estado: EstadoSugerencia) {
      const { data, error } = await supabase.from('sugerencias').update({ estado }).eq('id', id).select('id');
      if (error) fallar('cambiar el estado', error);
      // Sin permiso, RLS no da error: la fila no entra en el UPDATE y salen cero filas.
      if (data.length === 0) throw new ErrorRepositorio('No se cambió ninguna fila: ¿eres admin del equipo?');
      return exigir(id);
    },

    async archivar(id: string) {
      const { data, error } = await supabase.from('sugerencias').update({ archivada: true }).eq('id', id).select('id');
      if (error) fallar('archivar', error);
      if (data.length === 0) throw new ErrorRepositorio('No se archivó ninguna fila: ¿eres admin del equipo?');
    },

    async borrar(id: string) {
      const { data, error } = await supabase.from('sugerencias').delete().eq('id', id).select('id');
      if (error) fallar('borrar', error);
      // Igual que en UPDATE: sin permiso, RLS no da error y no se borra ninguna fila.
      if (data.length === 0) throw new ErrorRepositorio('No se borró ninguna fila: ¿eres admin del equipo?');
    },

    async resumen() {
      const base = () =>
        supabase
          .from('sugerencias')
          .select('*', { count: 'exact', head: true })
          .eq('team_id', equipoId)
          .eq('archivada', false);
      const total = await base();
      const nuevas = await base().eq('estado', 'nueva');
      if (total.error) fallar('resumen', total.error);
      if (nuevas.error) fallar('resumen', nuevas.error);
      return { total: total.count ?? 0, nuevas: nuevas.count ?? 0 };
    },
  };
}
