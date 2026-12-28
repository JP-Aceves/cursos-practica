"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { repositorio } from "./repositorio-actual";
import { comprobarAlta, leerAlta, type ResultadoAlta } from "./alta";
import { EstadoSugerencia, Sugerencia } from "../shared/sugerencias.ts";

export type ResultadoAccion = { ok: true } | { ok: false; error: string };

async function procesarAlta(datos: unknown): Promise<ResultadoAlta> {
  const valores = leerAlta(datos);
  const r = comprobarAlta(valores);
  if (!r.ok) return { ok: false, errores: r.errores, valores };
  try {
    const creada = await repositorio.crear(r.datos);
    return { ok: true, id: creada.id };
  } catch {
    return { ok: false, errores: {}, mensaje: "No se pudo guardar. Inténtalo de nuevo.", valores };
  }
}

// Para useActionState: recibe el estado anterior y el FormData.
export async function crearSugerencia(_previo: ResultadoAlta | null, form: FormData): Promise<ResultadoAlta> {
  const r = await procesarAlta(form);
  if (r.ok) redirect(`/sugerencias/${r.id}`);
  return r;
}

// Para React Hook Form: recibe un objeto y devuelve el resultado.
export async function crearSugerenciaDesdeObjeto(datos: unknown): Promise<ResultadoAlta> {
  return procesarAlta(datos);
}

async function ejecutar(trabajo: () => Promise<unknown>): Promise<ResultadoAccion> {
  try {
    await trabajo();
  } catch {
    return { ok: false, error: "No se pudo completar. Inténtalo de nuevo." };
  }
  refresh();
  return { ok: true };
}

const Id = Sugerencia.shape.id;

export async function votar(id: string): Promise<ResultadoAccion> {
  if (!Id.safeParse(id).success) return { ok: false, error: "Sugerencia no válida." };
  return ejecutar(() => repositorio.votar(id));
}

export async function cambiarEstado(id: string, estado: string): Promise<ResultadoAccion> {
  const e = EstadoSugerencia.safeParse(estado);
  if (!Id.safeParse(id).success || !e.success) return { ok: false, error: "Datos no válidos." };
  return ejecutar(() => repositorio.cambiarEstado(id, e.data));
}

export async function archivar(id: string): Promise<ResultadoAccion> {
  if (!Id.safeParse(id).success) return { ok: false, error: "Sugerencia no válida." };
  return ejecutar(() => repositorio.archivar(id));
}
