import * as z from 'zod';
import { Libro, type Carga } from './tipos.ts';

const Libros = z.array(Libro);

export async function cargarLibros(url: string): Promise<Carga<Libro[]>> {
  let res: Response;
  try {
    res = await fetch(url);
  } catch (e: unknown) {
    return { fase: 'error', motivo: e instanceof Error ? e.message : 'fallo de red' };
  }
  if (!res.ok) return { fase: 'error', motivo: `HTTP ${res.status}` };

  const crudo: unknown = await res.json().catch(() => undefined);
  const resultado = Libros.safeParse(crudo);
  return resultado.success
    ? { fase: 'lista', datos: resultado.data }
    : { fase: 'error', motivo: 'formato inesperado' };
}
