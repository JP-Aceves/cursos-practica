"use server";

import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import * as z from "zod";
import { servicioActual } from "./dal";
import { etiquetaResumen } from "./resumen-equipo";
import { ErrorPermiso, type ServicioBuzon } from "./servicio-buzon";
import { comprobarAlta, leerAlta, type ResultadoAlta } from "./alta";
import { EstadoSugerencia } from "../shared/sugerencias.ts";
import { emitirDesdeElServidor } from "./analitica/emisor";

export type ResultadoAccion = { ok: true } | { ok: false; error: string };

// Primero la sesión y el equipo (si faltan, `redirect` lanza y no debe atraparlo ningún `catch`);
// después el trabajo, donde sí se atrapan los errores esperados.
async function ejecutar(
  trabajo: (servicio: ServicioBuzon) => Promise<unknown>,
  cambiaElResumen = true,
  alTerminar?: (servicio: ServicioBuzon) => void,
): Promise<ResultadoAccion> {
  const servicio = await servicioActual();
  try {
    await trabajo(servicio);
  } catch (error) {
    if (error instanceof ErrorPermiso) return { ok: false, error: error.message };
    return { ok: false, error: "No se pudo completar. Inténtalo de nuevo." };
  }
  // updateTag solo existe en Server Actions: quien escribe ve su cambio en la siguiente lectura.
  if (cambiaElResumen) updateTag(etiquetaResumen(servicio.equipoId));
  refresh();
  alTerminar?.(servicio);
  return { ok: true };
}

async function procesarAlta(datos: unknown): Promise<ResultadoAlta> {
  const servicio = await servicioActual();
  const valores = leerAlta(datos);
  const r = comprobarAlta(valores);
  if (!r.ok) return { ok: false, errores: r.errores, valores };
  try {
    const creada = await servicio.crear(r.datos);
    updateTag(etiquetaResumen(servicio.equipoId));
    // El hecho es del equipo: el evento sale del servidor y no lleva a la persona.
    emitirDesdeElServidor()(servicio.equipoId, "suggestion_created", {
      source: "app",
      has_labels: r.datos.etiquetas.length > 0,
    });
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

// Las ids de la base son UUID: cualquier otra cosa se rechaza antes de llegar a la consulta.
const Id = z.uuid();

export async function votar(id: string): Promise<ResultadoAccion> {
  if (!Id.safeParse(id).success) return { ok: false, error: "Sugerencia no válida." };
  // Un voto no cambia ni el total ni las nuevas: el resumen cacheado sigue valiendo.
  return ejecutar((s) => s.votar(id), false);
}

export async function cambiarEstado(id: string, estado: string): Promise<ResultadoAccion> {
  const e = EstadoSugerencia.safeParse(estado);
  if (!Id.safeParse(id).success || !e.success) return { ok: false, error: "Datos no válidos." };
  const nuevoEstado = e.data;
  return ejecutar(
    (s) => s.cambiarEstado(id, nuevoEstado),
    true,
    (s) => {
      // `nueva` es volver atrás, no clasificar.
      if (nuevoEstado !== "nueva") emitirDesdeElServidor()(s.equipoId, "suggestion_triaged", { new_status: nuevoEstado });
    },
  );
}

export async function archivar(id: string): Promise<ResultadoAccion> {
  if (!Id.safeParse(id).success) return { ok: false, error: "Sugerencia no válida." };
  return ejecutar((s) => s.archivar(id));
}

export async function borrar(id: string): Promise<ResultadoAccion> {
  if (!Id.safeParse(id).success) return { ok: false, error: "Sugerencia no válida." };
  return ejecutar((s) => s.borrar(id));
}
