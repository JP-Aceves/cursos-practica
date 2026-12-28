import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../shared/database.types.ts';
import type { Sincronizacion } from './sincronizar.ts';

export type Resumen = {
  revisados: number;
  // Clientes cuyo estado en la base no era el de Stripe: un evento se perdió o llegó roto.
  corregidos: string[];
  fallidos: { customerId: string; motivo: string }[];
};

export const resumenVacio = (): Resumen => ({ revisados: 0, corregidos: [], fallidos: [] });

// Los `cus_…` ligados a un equipo, de cien en cien y en un orden estable.
export async function listarClientes(admin: SupabaseClient<Database>, tamano = 100): Promise<string[][]> {
  const lotes: string[][] = [];
  for (let desde = 0; ; desde += tamano) {
    const { data, error } = await admin
      .from('stripe_customers')
      .select('customer_id')
      .order('created_at')
      .order('customer_id')
      .range(desde, desde + tamano - 1);
    if (error) throw new Error(`listar los clientes de Stripe: ${error.message}`, { cause: error });
    if (data.length === 0) return lotes;
    lotes.push(data.map((fila) => fila.customer_id));
    if (data.length < tamano) return lotes;
  }
}

// Un cliente que falla no detiene a los demás: se anota y se sigue. Se va de uno en uno para no
// agotar el límite de peticiones de Stripe con un lote grande.
export async function reconciliarLote(
  clientes: readonly string[],
  sincronizar: (customerId: string) => Promise<Sincronizacion>,
): Promise<Resumen> {
  const resumen = resumenVacio();
  for (const customerId of clientes) {
    resumen.revisados++;
    try {
      const { resultado, estadoAnterior, estado } = await sincronizar(customerId);
      if (resultado === 'aplicado' && estadoAnterior !== estado) resumen.corregidos.push(customerId);
    } catch (error) {
      resumen.fallidos.push({ customerId, motivo: error instanceof Error ? error.message : String(error) });
    }
  }
  return resumen;
}

export function sumar(a: Resumen, b: Resumen): Resumen {
  return {
    revisados: a.revisados + b.revisados,
    corregidos: [...a.corregidos, ...b.corregidos],
    fallidos: [...a.fallidos, ...b.fallidos],
  };
}
