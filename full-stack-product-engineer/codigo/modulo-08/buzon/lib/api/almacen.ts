import type { NuevaSugerencia } from '../../shared/sugerencias.ts';
import type { SugerenciaPublica } from '../../shared/api.ts';
import type { Posicion } from './cursor.ts';

export type FilaClave = { id: string; equipoId: string; hash: string; revocada: boolean };

export type PaginaAlmacen = { items: SugerenciaPublica[]; siguiente: Posicion | null };

// Todo lo que la API necesita de la base. Cada método que toca sugerencias recibe el equipo:
// la clave secreta se salta RLS, así que el filtro por equipo lo escribe esta capa.
export interface AlmacenApi {
  buscarClave(prefijo: string): Promise<FilaClave | null>;
  marcarUso(claveId: string): Promise<void>;
  listar(
    equipoId: string,
    opciones: { limit: number; despuesDe: Posicion | null },
  ): Promise<PaginaAlmacen>;
  obtener(equipoId: string, id: string): Promise<SugerenciaPublica | null>;
  crear(equipoId: string, datos: NuevaSugerencia): Promise<SugerenciaPublica | 'duplicada'>;
}
