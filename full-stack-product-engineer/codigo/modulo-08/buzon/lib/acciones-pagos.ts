"use server";

import { redirect } from "next/navigation";
import { entornoServidor } from "../shared/env.ts";
import { puedeContratar } from "../shared/plan.ts";
import { contextoActual, leerSesion } from "./dal.ts";
import { ErrorPermiso } from "./servicio-buzon.ts";
import { clienteStripe } from "./stripe/cliente.ts";
import { abrirCheckout, abrirPortalDeClientes, Plan, precioDelPlan } from "./stripe/checkout.ts";
import { asegurarClienteDeStripe, clienteDelEquipo } from "./stripe/clientes.ts";
import { clienteAdmin } from "./supabase/admin.ts";
import { suscripcionActual } from "./suscripcion.ts";

// Una Server Action es un endpoint público: se comprueba la sesión, el rol y el plan dentro,
// aunque el botón solo se pinte para el admin.
export async function suscribirse(form: FormData) {
  const plan = Plan.parse(form.get("plan"));
  const contexto = await contextoActual();
  if (contexto.rol !== "admin") throw new ErrorPermiso("Solo el admin del equipo puede contratar el plan.");
  // Con una suscripción viva, un segundo Checkout cobraría dos veces: se gestiona en la cuenta.
  if (!puedeContratar(await suscripcionActual(), new Date())) redirect("/cuenta");

  const { data: equipo, error } = await contexto.cliente.from("teams").select("id, nombre").eq("id", contexto.equipoId).single();
  if (error) throw new Error("No se pudo leer el equipo", { cause: error });

  const entorno = entornoServidor();
  const stripe = clienteStripe();
  const sesion = await leerSesion();
  const customerId = await asegurarClienteDeStripe({ stripe, admin: clienteAdmin() }, equipo, sesion?.email ?? null);
  const url = await abrirCheckout(stripe, {
    equipoId: equipo.id,
    customerId,
    precio: precioDelPlan(plan, entorno),
    origen: entorno.NEXT_PUBLIC_APP_URL,
  });
  // `redirect` lanza una excepción: va al final y fuera de cualquier `try`.
  redirect(url);
}

export async function gestionarSuscripcion() {
  const contexto = await contextoActual();
  if (contexto.rol !== "admin") throw new ErrorPermiso("Solo el admin del equipo gestiona la suscripción.");

  const customerId = await clienteDelEquipo(clienteAdmin(), contexto.equipoId);
  if (!customerId) redirect("/precios");

  const entorno = entornoServidor();
  redirect(await abrirPortalDeClientes(clienteStripe(), customerId, entorno.NEXT_PUBLIC_APP_URL));
}
