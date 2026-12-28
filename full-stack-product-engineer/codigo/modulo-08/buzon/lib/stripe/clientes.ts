import type Stripe from 'stripe';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../shared/database.types.ts';

export class ErrorStripe extends Error {}

type Admin = SupabaseClient<Database>;

export async function clienteDelEquipo(admin: Admin, equipoId: string): Promise<string | null> {
  const { data, error } = await admin.from('stripe_customers').select('customer_id').eq('team_id', equipoId).maybeSingle();
  if (error) throw new ErrorStripe(`leer el cliente de Stripe: ${error.message}`, { cause: error });
  return data?.customer_id ?? null;
}

export async function equipoDelCliente(admin: Admin, customerId: string): Promise<string | null> {
  const { data, error } = await admin.from('stripe_customers').select('team_id').eq('customer_id', customerId).maybeSingle();
  if (error) throw new ErrorStripe(`leer el equipo del cliente: ${error.message}`, { cause: error });
  return data?.team_id ?? null;
}

// Crea el cliente de Stripe del equipo si no existe y lo liga antes de que nadie pague. La clave de
// idempotencia hace que, si el proceso muere entre la llamada a Stripe y el INSERT, el reintento
// recupere el mismo `cus_…` en vez de crear un segundo cliente (Stripe la recuerda 24 horas).
export async function asegurarClienteDeStripe(
  deps: { stripe: Stripe; admin: Admin },
  equipo: { id: string; nombre: string },
  email: string | null,
): Promise<string> {
  const existente = await clienteDelEquipo(deps.admin, equipo.id);
  if (existente) return existente;

  const creado = await deps.stripe.customers.create(
    { name: equipo.nombre, ...(email ? { email } : {}), metadata: { team_id: equipo.id } },
    { idempotencyKey: `cliente-del-equipo-${equipo.id}` },
  );
  // Dos pestañas a la vez: la segunda inserción choca con la clave primaria y se queda con la primera.
  const { error } = await deps.admin
    .from('stripe_customers')
    .upsert({ team_id: equipo.id, customer_id: creado.id }, { onConflict: 'team_id', ignoreDuplicates: true });
  if (error) throw new ErrorStripe(`guardar el cliente de Stripe: ${error.message}`, { cause: error });
  return (await clienteDelEquipo(deps.admin, equipo.id)) ?? creado.id;
}
