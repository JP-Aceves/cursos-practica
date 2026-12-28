import type { SupabaseClient } from '@supabase/supabase-js';
import type Stripe from 'stripe';
import * as z from 'zod';
import type { Database } from '../../shared/database.types.ts';

type Admin = SupabaseClient<Database>;

export type ApiDePostHog = {
  host: string; // https://eu.posthog.com: la API del panel, no la de ingesta (eu.i.posthog.com)
  proyecto: string;
  claveDeApi: string; // una clave personal: solo en el servidor
  peticion?: typeof fetch;
};

const Personas = z.object({ results: z.array(z.object({ id: z.string() })) });

// 1. PostHog: buscar a la persona por su distinct_id y borrarla con sus eventos y grabaciones.
// El borrado es asíncrono: la API acepta la petición y PostHog borra después.
export async function suprimirEnPostHog(api: ApiDePostHog, distinctId: string): Promise<'borrada' | 'no-existe'> {
  const pedir = api.peticion ?? fetch;
  const cabeceras = { Authorization: `Bearer ${api.claveDeApi}` };
  const base = `${api.host}/api/projects/${api.proyecto}/persons`;

  const busqueda = await pedir(`${base}/?distinct_id=${encodeURIComponent(distinctId)}`, { headers: cabeceras });
  if (!busqueda.ok) throw new Error(`PostHog: buscar a la persona dio ${busqueda.status}`);
  const persona = Personas.parse(await busqueda.json()).results[0];
  if (!persona) return 'no-existe';

  const borrado = await pedir(`${base}/${persona.id}/?delete_events=true&delete_recordings=true`, {
    method: 'DELETE',
    headers: cabeceras,
  });
  if (!borrado.ok) throw new Error(`PostHog: borrar a la persona dio ${borrado.status}`);
  return 'borrada';
}

// 2. Stripe: el cliente es del equipo. Solo se borra si el equipo se va con la persona, y borrar
// un cliente de Stripe es permanente y cancela sus suscripciones activas.
export async function suprimirEnStripe(stripe: Pick<Stripe, 'customers'>, customerId: string): Promise<void> {
  await stripe.customers.del(customerId);
}

// 3. Supabase: la cuenta. Perfil, pertenencias y votos caen en cascada; lo que escribió se queda
// sin autor (migración `borrar_personas`).
export async function suprimirEnSupabase(admin: Admin, usuarioId: string): Promise<void> {
  const { error } = await admin.auth.admin.deleteUser(usuarioId);
  if (error) throw new Error(`Supabase: borrar la cuenta falló: ${error.message}`, { cause: error });
}

export type Resultado = { posthog: 'borrada' | 'no-existe'; equiposBorrados: string[] };

// Los equipos en los que la persona es la única: se van con ella, y con ellos su cliente de Stripe.
async function equiposSoloDe(admin: Admin, usuarioId: string): Promise<string[]> {
  const { data: mios, error } = await admin.from('memberships').select('team_id').eq('user_id', usuarioId);
  if (error) throw new Error(`leer los equipos: ${error.message}`, { cause: error });
  const solos: string[] = [];
  for (const { team_id } of mios) {
    const { count, error: e } = await admin.from('memberships').select('*', { count: 'exact', head: true }).eq('team_id', team_id);
    if (e) throw new Error(`contar miembros: ${e.message}`, { cause: e });
    if (count === 1) solos.push(team_id);
  }
  return solos;
}

// El procedimiento entero. El orden importa: primero lo que vive fuera, que se puede repetir, y la
// cuenta al final, porque sin ella ya no se sabe a qué equipos pertenecía.
export async function suprimirPersona(
  deps: { admin: Admin; stripe: Pick<Stripe, 'customers'>; posthog: ApiDePostHog },
  usuarioId: string,
): Promise<Resultado> {
  const equipos = await equiposSoloDe(deps.admin, usuarioId);
  const posthog = await suprimirEnPostHog(deps.posthog, usuarioId);
  for (const equipo of equipos) {
    const { data, error } = await deps.admin.from('stripe_customers').select('customer_id').eq('team_id', equipo).maybeSingle();
    if (error) throw new Error(`leer el cliente de Stripe: ${error.message}`, { cause: error });
    if (data) await suprimirEnStripe(deps.stripe, data.customer_id);
    const borrado = await deps.admin.from('teams').delete().eq('id', equipo);
    if (borrado.error) throw new Error(`borrar el equipo: ${borrado.error.message}`, { cause: borrado.error });
  }
  await suprimirEnSupabase(deps.admin, usuarioId);
  return { posthog, equiposBorrados: equipos };
}
