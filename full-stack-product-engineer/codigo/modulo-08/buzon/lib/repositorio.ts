import type { EstadoSugerencia, NuevaSugerencia, Sugerencia } from "../shared/sugerencias.ts";

// La Data API corta en silencio en `max_rows` (1000 en la pila local): toda lista pagina.
export const TAMANO_PAGINA = 20;

export type Filtro = { estado: EstadoSugerencia | "todas"; q: string; archivadas: boolean; pagina: number };

export type Pagina<T> = { filas: T[]; hayMas: boolean };

export interface Repositorio {
  listar(filtro: Filtro): Promise<Pagina<Sugerencia>>;
  obtener(id: string): Promise<Sugerencia | null>;
  crear(datos: NuevaSugerencia): Promise<Sugerencia>;
  votar(id: string): Promise<Sugerencia>;
  cambiarEstado(id: string, estado: EstadoSugerencia): Promise<Sugerencia>;
  archivar(id: string): Promise<void>;
  borrar(id: string): Promise<void>;
  resumen(): Promise<{ total: number; nuevas: number }>;
}

export class ErrorRepositorio extends Error {}
