import { createClient } from '@supabase/supabase-js';
import type { Database } from '../../shared/database.types.ts';
import { entornoServidor } from '../../shared/env.ts';

// Cliente con la clave secreta: se salta RLS. Solo se importa desde código de servidor.
export function clienteAdmin() {
  const entorno = entornoServidor();
  return createClient<Database>(entorno.NEXT_PUBLIC_SUPABASE_URL, entorno.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
