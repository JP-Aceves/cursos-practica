"use server";

import { redirect } from "next/navigation";
import { Entrada, NombreDeEquipo, Registro, SoloCorreo } from "../shared/auth.ts";
import { entornoPublico } from "../shared/env.ts";
import { verificarSesion } from "./dal.ts";
import { emitirDesdeElServidor } from "./analitica/emisor.ts";
import { crearClienteServidor } from "./supabase/servidor.ts";

export type EstadoSesion = { error?: string; aviso?: string; valores?: { nombre?: string; email?: string } };

const texto = (form: FormData, campo: string) => {
  const valor = form.get(campo);
  return typeof valor === "string" ? valor : "";
};

export async function entrar(_previo: EstadoSesion, form: FormData): Promise<EstadoSesion> {
  const valores = { email: texto(form, "email") };
  const datos = Entrada.safeParse({ email: valores.email, clave: texto(form, "clave") });
  if (!datos.success) return { error: "Escribe tu correo y tu contraseña.", valores };
  const supabase = await crearClienteServidor();
  const { error } = await supabase.auth.signInWithPassword({ email: datos.data.email, password: datos.data.clave });
  // Un solo mensaje: no dice si el correo existe.
  if (error) return { error: "Correo o contraseña incorrectos.", valores };
  redirect("/");
}

export async function registrar(_previo: EstadoSesion, form: FormData): Promise<EstadoSesion> {
  const valores = { nombre: texto(form, "nombre"), email: texto(form, "email") };
  const datos = Registro.safeParse({ ...valores, clave: texto(form, "clave") });
  if (!datos.success) return { error: datos.error.issues[0]?.message ?? "Datos no válidos.", valores };
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.auth.signUp({
    email: datos.data.email,
    password: datos.data.clave,
    // `data` acaba en raw_user_meta_data: de ahí lo lee el disparador que crea el perfil.
    options: { data: { nombre: datos.data.nombre } },
  });
  if (error) return { error: "No se pudo crear la cuenta con esos datos.", valores };
  // Con la confirmación por correo activada (lo normal en producción) no hay sesión todavía.
  if (!data.session) return { aviso: "Revisa tu correo para confirmar la cuenta.", valores };
  redirect("/");
}

export async function entrarConEnlace(_previo: EstadoSesion, form: FormData): Promise<EstadoSesion> {
  const valores = { email: texto(form, "email") };
  const datos = SoloCorreo.safeParse(valores);
  if (!datos.success) return { error: "Escribe un correo válido.", valores };
  const supabase = await crearClienteServidor();
  await supabase.auth.signInWithOtp({
    email: datos.data.email,
    options: { shouldCreateUser: false, emailRedirectTo: `${entornoPublico().NEXT_PUBLIC_APP_URL}/auth/confirmar` },
  });
  // Misma respuesta exista o no la cuenta.
  return { aviso: "Si el correo está registrado, recibirás un enlace para entrar.", valores };
}

// Cerrar sesión cambia el estado: va por POST (un formulario con Server Action), nunca por un GET.
export async function salir() {
  const supabase = await crearClienteServidor();
  await supabase.auth.signOut();
  redirect("/entrar");
}

export async function crearEquipo(_previo: EstadoSesion, form: FormData): Promise<EstadoSesion> {
  await verificarSesion();
  const datos = NombreDeEquipo.safeParse({ nombre: texto(form, "nombre") });
  if (!datos.success) return { error: datos.error.issues[0]?.message ?? "Datos no válidos." };
  const supabase = await crearClienteServidor();
  const { data: equipoId, error } = await supabase.rpc("crear_equipo", { nombre_equipo: datos.data.nombre });
  if (error) return { error: "No se pudo crear el equipo." };
  emitirDesdeElServidor()(equipoId, "team_created", {});
  redirect("/");
}
