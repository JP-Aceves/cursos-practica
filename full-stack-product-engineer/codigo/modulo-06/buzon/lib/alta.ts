import * as z from "zod";
import { NuevaSugerencia } from "../shared/sugerencias.ts";

export type ValoresAlta = { titulo: string; etiquetas: string[] };
export type ErroresAlta = { titulo?: string[]; etiquetas?: string[] };

export type ResultadoAlta =
  | { ok: true; id: string }
  | { ok: false; errores: ErroresAlta; mensaje?: string; valores: ValoresAlta };

const soloTexto = (valores: unknown[]): string[] =>
  valores.filter((v): v is string => typeof v === "string");

// Lo que llega es un FormData o un objeto: se queda con los dos campos y con texto.
export function leerAlta(datos: unknown): ValoresAlta {
  if (datos instanceof FormData) {
    return { titulo: soloTexto([datos.get("titulo")])[0] ?? "", etiquetas: soloTexto(datos.getAll("etiquetas")) };
  }
  const objeto = typeof datos === "object" && datos !== null ? (datos as Record<string, unknown>) : {};
  return {
    titulo: soloTexto([objeto.titulo])[0] ?? "",
    etiquetas: Array.isArray(objeto.etiquetas) ? soloTexto(objeto.etiquetas) : [],
  };
}

export function comprobarAlta(valores: ValoresAlta) {
  const r = NuevaSugerencia.safeParse(valores);
  if (r.success) return { ok: true as const, datos: r.data };
  return { ok: false as const, errores: z.flattenError(r.error).fieldErrors };
}
