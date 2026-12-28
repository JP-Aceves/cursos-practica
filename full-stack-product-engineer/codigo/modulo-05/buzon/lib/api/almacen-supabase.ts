import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, Tables } from '../../shared/database.types.ts';
import type { NuevaSugerencia } from '../../shared/sugerencias.ts';
import { SugerenciaPublica } from '../../shared/api.ts';
import type { AlmacenApi } from './almacen.ts';

type Cliente = SupabaseClient<Database>;
type Fila = Tables<'sugerencias_con_votos'>;

export class ErrorAlmacen extends Error {}

// La base devuelve la fecha como «2026-11-23T10:00:00.123456+00:00»: la API la entrega en UTC.
function aPublica(fila: Fila): SugerenciaPublica {
  return SugerenciaPublica.parse({
    id: fila.id,
    titulo: fila.titulo,
    etiquetas: fila.etiquetas,
    estado: fila.estado,
    votos: fila.votos ?? 0,
    creada: new Date(fila.created_at!).toISOString(),
    origen: fila.origen,
    clasificacion:
      fila.categoria === null
        ? null
        : { categoria: fila.categoria, urgencia: fila.urgencia, resumen: fila.resumen_ia },
  });
}

function fallar(accion: string, error: { message: string }): never {
  throw new ErrorAlmacen(`${accion}: ${error.message}`, { cause: error });
}

// `admin` lleva la clave secreta y se salta RLS: cada consulta filtra por `team_id`.
export function almacenApiSupabase(admin: Cliente): AlmacenApi {
  return {
    async buscarClave(prefijo) {
      const { data, error } = await admin
        .from('api_keys')
        .select('id, team_id, hash, revocada_at')
        .eq('prefijo', prefijo)
        .maybeSingle();
      if (error) fallar('buscar la clave', error);
      if (data === null) return null;
      return { id: data.id, equipoId: data.team_id, hash: data.hash, revocada: data.revocada_at !== null };
    },

    async marcarUso(claveId) {
      const { error } = await admin.from('api_keys').update({ usada_at: new Date().toISOString() }).eq('id', claveId);
      if (error) fallar('anotar el uso de la clave', error);
    },

    async listar(equipoId, { limit, despuesDe }) {
      let consulta = admin
        .from('sugerencias_con_votos')
        .select('*')
        .eq('team_id', equipoId)
        .eq('archivada', false)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(limit + 1); // una de más: dice si hay otra página sin contar toda la tabla
      if (despuesDe !== null) {
        // El cursor ya está validado como fecha y uuid: no puede colar otro filtro.
        consulta = consulta.or(
          `created_at.lt.${despuesDe.creada},and(created_at.eq.${despuesDe.creada},id.lt.${despuesDe.id})`,
        );
      }
      const { data, error } = await consulta;
      if (error) fallar('listar', error);
      const pagina = data.slice(0, limit);
      const ultima = pagina.at(-1);
      return {
        items: pagina.map(aPublica),
        siguiente:
          data.length > limit && ultima ? { creada: ultima.created_at!, id: ultima.id! } : null,
      };
    },

    async obtener(equipoId, id) {
      const { data, error } = await admin
        .from('sugerencias_con_votos')
        .select('*')
        .eq('team_id', equipoId)
        .eq('id', id)
        .maybeSingle();
      if (error) fallar('obtener', error);
      return data === null ? null : aPublica(data);
    },

    async crear(equipoId, datos: NuevaSugerencia) {
      const { data, error } = await admin
        .from('sugerencias')
        .insert({ team_id: equipoId, titulo: datos.titulo, etiquetas: datos.etiquetas, origen: 'api' })
        .select('id')
        .single();
      // 23505: el índice único de título vivo por equipo.
      if (error?.code === '23505') return 'duplicada';
      if (error) fallar('crear', error);
      const creada = await this.obtener(equipoId, data.id);
      if (creada === null) throw new ErrorAlmacen('La sugerencia recién creada no aparece');
      return creada;
    },
  };
}
