import { z } from 'zod';
import type { Filtro, Libro } from '../tipos.ts';

const API = 'http://localhost:3000';

const LibroSchema = z.object({
  id: z.string(),
  titulo: z.string(),
  autor: z.string(),
  estado: z.enum(['por-leer', 'leyendo', 'leido']),
  paginas: z.number(),
  favorito: z.boolean(),
});

async function pedir(ruta: string, init?: RequestInit): Promise<unknown> {
  const r = await fetch(`${API}${ruta}`, init);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.status === 204 ? null : r.json();
}

export async function getLibros(filtro: Filtro, signal: AbortSignal): Promise<Libro[]> {
  const consulta = filtro === 'todos' ? '' : `?estado=${encodeURIComponent(filtro)}`;
  return z.array(LibroSchema).parse(await pedir(`/libros${consulta}`, { signal }));
}

export async function getLibro(id: string, signal: AbortSignal): Promise<Libro> {
  return LibroSchema.parse(await pedir(`/libros/${id}`, { signal }));
}

export async function crearLibro(datos: { titulo: string; autor: string }): Promise<Libro> {
  const respuesta = await pedir('/libros', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos),
  });
  return LibroSchema.parse(respuesta);
}

export async function cambiarLibro(id: string, cambios: Partial<Omit<Libro, 'id'>>): Promise<Libro> {
  const respuesta = await pedir(`/libros/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cambios),
  });
  return LibroSchema.parse(respuesta);
}

export async function borrarLibro(id: string): Promise<void> {
  await pedir(`/libros/${id}`, { method: 'DELETE' });
}
