import { entrar, conClaveSecreta } from '../rls/clientes.ts';

// Un equipo nuevo por prueba: `crear_equipo` lo crea, hace admin a Ana y abre su suscripción gratuita.
export async function equipoNuevo(nombre: string) {
  const ana = await entrar('ana');
  const { data, error } = await ana.rpc('crear_equipo', { nombre_equipo: nombre });
  if (error) throw error;
  return { id: data as string, ana };
}

let contador = 0;
export const clienteNuevo = () => `cus_prueba_${Date.now()}_${contador++}`;

export async function ligar(equipoId: string, customerId: string) {
  const { error } = await conClaveSecreta().from('stripe_customers').insert({ team_id: equipoId, customer_id: customerId });
  if (error) throw error;
}

export async function filaDe(equipoId: string) {
  const { data, error } = await conClaveSecreta().from('subscriptions').select('*').eq('team_id', equipoId).single();
  if (error) throw error;
  return data;
}

export async function borrarEventos(ids: string[]) {
  await conClaveSecreta().from('webhook_events').delete().eq('proveedor', 'stripe').in('evento_id', ids);
}
