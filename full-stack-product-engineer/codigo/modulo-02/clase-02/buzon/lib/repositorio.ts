import type { EstadoSugerencia, NuevaSugerencia, Sugerencia } from "../shared/sugerencias.ts";

export type Filtro = { estado: EstadoSugerencia | "todas"; q: string; archivadas: boolean };

export interface Repositorio {
  listar(filtro: Filtro): Promise<Sugerencia[]>;
  obtener(id: string): Promise<Sugerencia | null>;
  crear(datos: NuevaSugerencia): Promise<Sugerencia>;
  votar(id: string): Promise<Sugerencia>;
  cambiarEstado(id: string, estado: EstadoSugerencia): Promise<Sugerencia>;
  archivar(id: string): Promise<void>;
  resumen(): Promise<{ total: number; nuevas: number }>;
}

export class ErrorRepositorio extends Error {}
